"""Offline cohort checks with synthetic rows and the shipped aggregate."""

import json
import unittest
from pathlib import Path

from pipeline.reports import aggregate


def report(key, **changes):
    return dict(obs_id=key, time_start="2024-05-11T02:00Z", timestamp="2024-05-11T02:15Z",
                address_country="Canada", address_state="ON", see_aurora="True") | changes


class ReportTests(unittest.TestCase):
    def test_utc_hour_and_half_open_observation_window(self):
        data, audit = aggregate([
            report("a", time_start="2024-05-09T19:59:59-04:00"),
            report("b", time_start="2024-05-09T20:00-04:00", timestamp="2024-05-10T06:30+05:30"),
            report("c", time_start="2024-05-14T01:59:59+02:00", timestamp="2024-05-13T20:00-04:00"),
            report("d", time_start="2024-05-13T20:00-04:00"),
        ])
        s = data["series"]["both"]
        self.assertEqual(audit["outside_window"], 2)
        self.assertEqual(s["observed"], [1] + [0] * 94 + [1])
        self.assertEqual(s["submitted"], [0, 1] + [0] * 94)
        self.assertEqual(s["outside"], {"2024-05-14T00:00Z": 1})

    def test_first_id_wins_and_distinct_coincident_reports_survive(self):
        data, audit = aggregate([
            report("a"), report(" a ", address_state="QC"), report("b"),
            report("c", see_aurora="False"), report("c"),
        ])
        self.assertEqual(audit["duplicate_id"], 2)
        self.assertEqual(data["series"]["ON"]["observed"][26], 2)
        self.assertEqual(sum(data["series"]["QC"]["observed"]), 0)

    def test_exclusions_and_localized_country_labels(self):
        data, audit = aggregate([
            report(None), report("a", time_start=""), report("b", time_start="invalid"),
            report("c", time_start="2024-05-11 02:00"), report("d", address_country=None),
            report("e", address_state=" "), report("f", address_country="US"),
            report("g", address_state="NB"), report("h", see_aurora="False"),
            report("i", see_aurora=None), report("j", address_country="Canadá"),
            report("k", address_country="加拿大", address_state=" qc "),
            report("l", address_country="Kanada"),
        ])
        self.assertEqual(audit, dict(rows=13, missing_id=1, invalid_start=3, missing_geography=2,
                                    other_geography=2, negative=1, unknown_sighting=1, included=3))
        self.assertEqual(data["series"]["QC"]["sameHour"], 1)

    def test_missing_early_and_late_receipts_never_reselect_the_cohort(self):
        data, _ = aggregate([
            report("a", timestamp=None), report("b", timestamp="bad"),
            report("c", timestamp="2024-05-09T23:59Z"), report("d", timestamp="2024-05-11T01:59Z"),
            report("e", timestamp="2024-06-01T00:01Z"), report("f", timestamp="2024-06-01T00:59Z"),
            report("g"),
        ])
        s = data["series"]["both"]
        self.assertEqual(s["observed"][26], 7)
        self.assertEqual(s["submitted"][25:27], [1, 1])
        self.assertEqual(s["outside"], {"2024-05-09T23:00Z": 1, "2024-06-01T00:00Z": 2})
        self.assertEqual((s["missing"], s["earlierThanStart"], s["sameHour"]), (2, 2, 1))
        self.assertEqual(s["medianMinutes"], 21 * 1440 - 119)
        self.assertIsNone(data["series"]["QC"]["medianMinutes"])


class ExportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = Path(__file__).resolve().parents[1] / "site" / "hourly.json"
        cls.data = json.loads(path.read_text(encoding="utf-8"))

    def test_only_aggregate_fields_and_hour_keys(self):
        self.assertEqual(set(self.data), {"start", "end", "series", "ottawaXRange"})
        self.assertEqual((self.data["start"], self.data["end"]), ("2024-05-10T00:00Z", "2024-05-14T00:00Z"))
        self.assertEqual(set(self.data["series"]), {"ON", "QC", "both"})
        self.assertEqual(len(self.data["ottawaXRange"]), 96)
        for s in self.data["series"].values():
            self.assertEqual(set(s), {"observed", "submitted", "outside", "missing", "earlierThanStart",
                                      "sameHour", "medianMinutes"})
            for key in s["outside"]:
                self.assertRegex(key, r"^2024-\d\d-\d\dT\d\d:00Z$")
                self.assertGreaterEqual(key, self.data["end"])
            for values in (s["observed"], s["submitted"], s["outside"].values()):
                self.assertTrue(all(type(n) is int and n >= 0 for n in values))

    def test_clock_totals_and_peak_hours(self):
        series = self.data["series"]
        for region, total, later in [("both", 79, 25), ("ON", 61, 20), ("QC", 18, 5)]:
            s = series[region]
            self.assertEqual((len(s["observed"]), len(s["submitted"])), (96, 96))
            self.assertEqual(sum(s["observed"]), total)
            self.assertEqual(sum(s["submitted"]), total - later)
            self.assertEqual(sum(s["outside"].values()), later)
            self.assertEqual((s["missing"], s["earlierThanStart"]), (0, 0))
        both = series["both"]
        for clock, peak, hours in [("observed", 34, [26]), ("submitted", 8, [27, 29])]:
            self.assertEqual(both[clock], [a + b for a, b in zip(series["ON"][clock], series["QC"][clock])])
            self.assertEqual(max(both[clock]), peak)
            self.assertEqual([h for h, n in enumerate(both[clock]) if n == peak], hours)
        self.assertEqual((both["submitted"][26], both["sameHour"], both["medianMinutes"]), (6, 18, 619))
