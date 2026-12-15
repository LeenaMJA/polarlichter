"""Build the aurora and station aggregates. Keep raw reports outside site/."""

import argparse
import hashlib
import json
from pathlib import Path
from urllib.request import Request, urlopen

from . import ottawa, reports

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "site" / "hourly.json"


def source(path: Path, url: str, sha256: str) -> Path:
    if path.is_file():
        content = path.read_bytes()
    else:
        print(f"Downloading {path.name} …", flush=True)
        with urlopen(Request(url, headers={"User-Agent": "Polarlichter/1.0"}), timeout=120) as r:
            content = r.read()
    if hashlib.sha256(content).hexdigest() != sha256:
        raise ValueError(f"SHA-256 mismatch for {path.name}. Check the source version.")
    if not path.is_file():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
    return path


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=ROOT / ".cache")
    parser.add_argument("--check", action="store_true", help="Compare against the bundled JSON")
    args = parser.parse_args()
    cache = args.cache.resolve()
    if any(cache.is_relative_to(ROOT / name) for name in ("site", "dist")):
        parser.error("Keep the input cache outside site/ and dist/")
    cleaned = source(cache / "cleaned.csv", reports.URL, reports.SHA256)
    ott = source(cache / "OTT.min", ottawa.URL, ottawa.SHA256)
    data, audit = reports.read(cleaned)
    data["ottawaXRange"] = ottawa.hourly_ranges(ott)
    print("Row audit", dict(audit))
    for region, counts in data["series"].items():
        print(region, "observed", sum(counts["observed"]), "submitted in window",
              sum(counts["submitted"]), "outside", sum(counts["outside"].values()),
              "missing", counts["missing"], "earlier than observation", counts["earlierThanStart"])
    encoded = (json.dumps(data, sort_keys=True, allow_nan=False) + "\n").encode()
    if args.check:
        if OUTPUT.read_bytes() != encoded:
            raise SystemExit("Aggregates differ from site/hourly.json")
        print("Aggregates are byte-identical.")
    else:
        OUTPUT.write_bytes(encoded)


if __name__ == "__main__":
    main()
