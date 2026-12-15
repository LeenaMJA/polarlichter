"""Ottawa observatory, northward field (X) in nanoteslas, from INTERMAGNET."""

from datetime import UTC, datetime, timedelta
from math import isfinite
from pathlib import Path

URL = (
    "https://imag-data.bgs.ac.uk/GIN_V1/GINServices?Request=GetData&format=iaga2002"
    "&observatoryIagaCode=OTT&samplesPerDay=Minute&publicationState=definitive"
    "&dataStartDate=2024-05-10&dataDuration=5"
)
SHA256 = "d8ae5ea32d1b83103f05b78c327538269f1a5a838d2811bcff1864b998b2a324"
_START = datetime(2024, 5, 10, tzinfo=UTC)
_HEADER = {
    "Format": "IAGA-2002",
    "IAGA Code": "OTT",
    "Reported": "XYZG",
    "Data Interval Type": "1-minute",
    "Data Type": "Definitive",
}


def hourly_ranges(path: Path) -> list[float]:
    """Validate the five-day file and return max(X) − min(X) for May 10–13 UTC."""
    lines = iter(path.read_text(encoding="ascii").splitlines())
    metadata = {}
    for line in lines:
        if line.split() == ["DATE", "TIME", "DOY", "OTTX", "OTTY", "OTTZ", "OTTG", "|"]:
            break
        # IAGA-2002 metadata values start in column 25.
        metadata[line[:24].strip()] = line[24:].rstrip("| ").strip()
    else:
        raise ValueError("Missing or unexpected Ottawa data columns")
    if any(metadata.get(key) != value for key, value in _HEADER.items()):
        raise ValueError("Expected definitive one-minute IAGA-2002 data for OTT")

    samples = []
    for index, line in enumerate(lines):
        expected = _START + timedelta(minutes=index)
        fields = line.split()
        if len(fields) != 7 or fields[:3] != expected.strftime("%Y-%m-%d %H:%M:00.000 %j").split():
            raise ValueError(f"Expected one Ottawa reading at {expected.isoformat()}")
        x = float(fields[3])
        if not isfinite(x) or x in (88888, 99999):  # Unobserved or missing in IAGA-2002
            raise ValueError(f"Invalid OTTX at {expected.isoformat()}")
        samples.append(x)
    if len(samples) != 5 * 1440:
        raise ValueError("Expected five complete UTC days of Ottawa readings")

    hours = (samples[i:i + 60] for i in range(0, 4 * 1440, 60))
    return [round(max(hour) - min(hour), 1) for hour in hours]
