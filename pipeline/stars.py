"""Rebuild the optional sky-map catalogue with python3 -B -m pipeline.stars [--check].

Adapted from David Nash / Astronomy Nexus, HYG v4.2, CC BY-SA 4.0.
Source and field notes: https://www.astronexus.com/projects/hyg-details
The filtered, reformatted stars.json subset retains the same licence:
https://creativecommons.org/licenses/by-sa/4.0/

Each row is [id, J2000 RA degrees, J2000 Dec degrees, visual magnitude,
B-V colour, proper name, approximate light-years]. Positive IDs are HIP.
For entries without HIP numbers, negate the original HYG ID to avoid collisions.
"""

import argparse
import csv
import gzip
import json
from pathlib import Path

from .__main__ import ROOT, source

URL = "https://www.astronexus.com/downloads/catalogs/hygdata_v42.csv.gz"
SHA256 = "5ca9431ff364c8002a4a3efa91b2b9296746aea1543374db4cb6b4fab049d601"
OUTPUT = ROOT / "site" / "stars.json"


def catalogue(path: Path) -> list[list]:
    stars = []
    with gzip.open(path, "rt", encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream):
            # The Sun (id 0) is not a fixed point on the celestial sphere.
            if row["id"] == "0" or not row["mag"] or float(row["mag"]) > 5.4:
                continue
            identifier = int(row["hip"]) if row["hip"] else -int(row["id"])
            ra = round(float(row["ra"]) * 15, 4) % 360
            dec = round(float(row["dec"]), 4)
            colour = float(row["ci"]) if row["ci"] else None
            # HYG flags missing or dubious parallaxes with distances >= 100,000 pc.
            pc = float(row["dist"] or 0)
            distance = round(pc * 3.26156, 1) if 0 < pc < 100000 else None
            stars.append([identifier, ra, dec, float(row["mag"]), colour,
                          row["proper"] or None, distance])
    if len(stars) != 2571 or len({star[0] for star in stars}) != len(stars):
        raise ValueError("Unexpected number of unique HYG entries")
    if not all(0 <= star[1] < 360 and -90 <= star[2] <= 90 for star in stars):
        raise ValueError("Invalid stellar coordinates")
    return sorted(stars, key=lambda star: (star[3], star[0]))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=ROOT / ".cache")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    cache = args.cache.resolve()
    if any(cache.is_relative_to(ROOT / name) for name in ("site", "dist")):
        parser.error("Keep the input cache outside site/ and dist/")
    stars = catalogue(source(cache / "hygdata_v42.csv.gz", URL, SHA256))
    encoded = (json.dumps(stars, separators=(",", ":"), allow_nan=False) + "\n").encode()
    if args.check:
        if OUTPUT.read_bytes() != encoded:
            raise SystemExit("Catalogue differs from site/stars.json")
        print(f"Verified {len(stars):,} stars byte for byte.")
    else:
        OUTPUT.write_bytes(encoded)
        print(f"Saved {len(stars):,} stars to site/stars.json.")


if __name__ == "__main__":
    main()
