# Archived astronomy data

The repository keeps the May 2024 aurora study and a separate star catalogue for reproducibility. The stellar photometry lessons use [stars.json](../site/stars.json). One quiz cites the two hourly counts from the study. The offline app omits the [complete hourly series](../site/hourly.json).

## Reproduce the files

Run from the project root with Python 3.11+ and its standard library.

```sh
python3 -B -m pipeline --check
python3 -B -m pipeline.stars --check
python3 -B -m unittest discover -s tests -v
```

The [aurora builder](../pipeline/__main__.py) prints the exclusion audit and cohort totals. Both builders download missing inputs to `.cache/`, verify SHA-256 and compare their output byte for byte with the checked-in JSON. For offline use, add `--cache /path/to/inputs` to each builder with the corresponding files below. Keep raw inputs private and outside `site/` and `dist/`. Omit `--check` to regenerate the corresponding JSON. If a checksum changes, inspect the source version and schema before updating the pin.

| Cached file and source | SHA-256 |
| --- | --- |
| [cleaned.csv](https://zenodo.org/api/records/16783265/files/web_observations_2014-08-01_to_2025-08-02_cleaned.csv/content) | `a411123264b2b5d364047cc47f417cc9310c9525d8866e6d03dbb69c5e636c21` |
| [OTT.min](https://imag-data.bgs.ac.uk/GIN_V1/GINServices?Request=GetData&format=iaga2002&observatoryIagaCode=OTT&samplesPerDay=Minute&publicationState=definitive&dataStartDate=2024-05-10&dataDuration=5) | `d8ae5ea32d1b83103f05b78c327538269f1a5a838d2811bcff1864b998b2a324` |
| [hygdata_v42.csv.gz](https://www.astronexus.com/downloads/catalogs/hygdata_v42.csv.gz) | `5ca9431ff364c8002a4a3efa91b2b9296746aea1543374db4cb6b4fab049d601` |

## One cohort, two clocks

MacDonald, New Mexico Consortium, Brandt Edson and Natsheh released [Aurorasaurus Web Observations (2014–2025)](https://zenodo.org/records/16783265) under CC0 (DOI 10.5281/zenodo.16783265). The [report pipeline](../pipeline/reports.py) uses only the cleaned CSV. The transformed CSV repeats the same observations. See [MacDonald et al., Table 1](https://www.frontiersin.org/journals/astronomy-and-space-sciences/articles/10.3389/fspas.2026.1883317/full#T1) for field definitions.

All 22,280 rows carry explicit `+00:00` offsets on all three time fields. The study uses 96 complete UTC hours to align both provinces with the station. It starts at 00:00 UTC on May 10, 2024 and excludes 00:00 UTC on May 14 onward. In Toronto and Montréal this runs from 20:00 on May 9 to 20:00 on May 13.

1. Trim `obs_id`, reject blanks and retain the first occurrence in file order before filtering. Distinct IDs survive coincident times and places.
2. Select by the quarter-hour observation start `time_start`. Reject missing, malformed or zone-naive starts. Ignore `time_end`, counting each sighting once.
3. Trim and match `address_state` (ON, QC) and `address_country` (Canada, Canadá, 加拿大, Kanada) case-insensitively. Require both labels and explicit `see_aurora=True`. Anonymous sightings qualify. No coordinate fallback is used.

| Sequential audit | Removed | Remaining |
| --- | ---: | ---: |
| Cleaned rows | — | 22,280 |
| Missing or duplicate ID, invalid start | 0 | 22,280 |
| Start outside window | 17,171 | 5,109 |
| Missing geography | 90 | 5,019 |
| Other geography | 4,931 | 88 |
| Negative sightings (8 ON, 1 QC) | 9 | 79 |
| Unknown sighting flag | 0 | 79 |

Floor each start and platform receipt (`timestamp`, often with fractional seconds) independently to its UTC hour. Zero-fill both series. Keep out-of-window receipts in their actual UTC hours. Missing or invalid receipts increment `missing` while the sighting stays in the cohort. Flag earlier receipts and retain their buckets. Compute the median from pooled nonnegative delays before rounding to minutes. This release has no missing or early receipts.

| Region | Sightings | Submitted in window | Later | Median delay |
| --- | ---: | ---: | ---: | ---: |
| Ontario | 61 | 41 | 20 | 11h 53m |
| Québec | 18 | 13 | 5 | 9h 47m |
| Combined | 79 | 54 | 25 | 10h 19m |

At 02:00 UTC on May 11, 34 sightings began and six reports arrived. Submissions peaked at eight each in the 03:00 and 05:00 hours. Overall, 18 receipts shared the start hour, 36 followed within the window and 25 arrived in 21 later hours through October 27. Every selection satisfies `sightings = in-window receipts + outside receipts + missing receipts`. The aggregate excludes identifiers, report coordinates, text and individual timestamp pairs.

**Counts cannot measure aurora brightness.** These voluntary reports depend on population, cloud cover, artificial light, internet access and recall. A [documented outage, Figure 4](https://doi.org/10.3389/fspas.2026.1883317) ran from May 10 at 23:10:24 to May 11 at 00:23:05 UTC. Its effect on reporting is unknown.

## Ottawa magnetic field

The [station parser](../pipeline/ottawa.py) validates the definitive IAGA-2002 metadata, columns and 7,200 consecutive minutes for OTT, May 10–14 UTC. It rejects nonfinite, missing or unobserved [northward X](https://geomag.nrcan.gc.ca/mag_fld/comp-en.php?wbdisable=true) values. May 14 checks coverage only. Each of the first 96 hours stores max(X) − min(X) across 60 readings, rounded to 0.1 nT. The maximum of 1,154.3 nT coincided with the sighting peak. One station cannot establish regional visibility or causation.

Credit goes to Natural Resources Canada’s Geological Survey of Canada for operating Ottawa and INTERMAGNET for observatory standards. The station data carry [INTERMAGNET’s terms](https://intermagnet.org/data_conditions.html) and [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), including the noncommercial restriction.

## Separate star catalogue

The [catalogue builder](../pipeline/stars.py) adapts David Nash / Astronomy Nexus’s [HYG 4.2](https://www.astronexus.com/projects/hyg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). It excludes the Sun and keeps 2,571 stars of visual magnitude 5.4 or brighter. [Fields](https://www.astronexus.com/projects/hyg-details) are Hipparcos ID (or negated HYG ID), J2000 right ascension and declination in degrees, magnitude, B−V colour, proper name and distance in light-years rounded to tenths. Distances become null when missing, nonpositive or at least 100,000 parsecs.
