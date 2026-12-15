"""Select positive sightings once, then independently bucket the two clocks."""

import csv
from collections import Counter
from collections.abc import Iterable, Mapping
from datetime import UTC, datetime, timedelta
from pathlib import Path
from statistics import median

URL = (
    "https://zenodo.org/api/records/16783265/files/"
    "web_observations_2014-08-01_to_2025-08-02_cleaned.csv/content"
)
SHA256 = "a411123264b2b5d364047cc47f417cc9310c9525d8866e6d03dbb69c5e636c21"
START = datetime(2024, 5, 10, tzinfo=UTC)
END = datetime(2024, 5, 14, tzinfo=UTC)
HOUR = timedelta(hours=1)
HOURS = (END - START) // HOUR
PROVINCES = ("ON", "QC")
COUNTRIES = {"canada", "canadá", "加拿大", "kanada"}
REQUIRED = {"obs_id", "time_start", "timestamp", "address_country", "address_state", "see_aurora"}


def utc(value: str) -> datetime | None:
    """Reject missing, malformed and zone-naive timestamps, regardless of host TZ."""
    try:
        dt = datetime.fromisoformat(value)
        return dt.astimezone(UTC) if dt.tzinfo is not None else None
    except (ValueError, OverflowError):
        return None


def label(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:00Z")


def summarize(pairs: list[tuple[datetime, datetime | None]]) -> dict:
    observed = [0] * HOURS
    submitted = [0] * HOURS
    outside = Counter()
    missing = earlier = same_hour = 0
    delays = []
    for start, receipt in pairs:
        i = (start - START) // HOUR
        observed[i] += 1
        if receipt is None:
            missing += 1
            continue
        j = (receipt - START) // HOUR
        if 0 <= j < HOURS:
            submitted[j] += 1
        else:
            outside[label(receipt)] += 1
        if receipt < start:
            earlier += 1
        else:
            delays.append((receipt - start).total_seconds())
        same_hour += i == j

    if sum(observed) != len(pairs) or sum(submitted) + outside.total() + missing != len(pairs):
        raise ValueError("Cohort accounting failed")
    return {
        "observed": observed,
        "submitted": submitted,
        "outside": dict(sorted(outside.items())),
        "missing": missing,
        "earlierThanStart": earlier,
        "sameHour": same_hour,
        "medianMinutes": round(median(delays) / 60) if delays else None,
    }


def aggregate(rows: Iterable[Mapping[str, str | None]]) -> tuple[dict, Counter]:
    seen = set()
    by_province = {province: [] for province in PROVINCES}
    audit = Counter()
    for row in rows:
        audit["rows"] += 1
        # Only the six allowlisted fields can affect the cohort.
        values = {key: (row.get(key) or "").strip() for key in REQUIRED}
        key = values["obs_id"]
        if not key:
            audit["missing_id"] += 1
            continue
        if key in seen:
            audit["duplicate_id"] += 1
            continue
        seen.add(key)
        start = utc(values["time_start"])
        if start is None:
            audit["invalid_start"] += 1
            continue
        if not START <= start < END:
            audit["outside_window"] += 1
            continue
        country = values["address_country"].casefold()
        province = values["address_state"].upper()
        if not country or not province:
            audit["missing_geography"] += 1
        elif country not in COUNTRIES or province not in PROVINCES:
            audit["other_geography"] += 1
        elif values["see_aurora"].casefold() == "false":
            audit["negative"] += 1
        elif values["see_aurora"].casefold() != "true":
            audit["unknown_sighting"] += 1
        else:
            audit["included"] += 1
            by_province[province].append((start, utc(values["timestamp"])))

    # Pool the observation pairs before taking the combined median.
    pooled = [pair for pairs in by_province.values() for pair in pairs]
    series = {code: summarize(pairs) for code, pairs in by_province.items()}
    series["both"] = summarize(pooled)
    return {"start": label(START), "end": label(END), "series": series}, audit


def read(path: Path) -> tuple[dict, Counter]:
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        missing = REQUIRED.difference(reader.fieldnames or [])
        if missing:
            raise ValueError(f"Missing cleaned CSV columns: {sorted(missing)}")
        return aggregate(reader)
