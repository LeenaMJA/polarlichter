import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

from pipeline.ottawa import hourly_ranges


class OttawaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start = datetime(2024, 5, 10, tzinfo=UTC)
        cls.header = """ Format                 IAGA-2002 |
 IAGA Code              OTT |
 Reported               XYZG |
 Data Interval Type     1-minute |
 Data Type              Definitive |
DATE TIME DOY OTTX OTTY OTTZ OTTG |
"""
        cls.rows = []
        for i in range(5 * 1440):
            t = start + timedelta(minutes=i)
            x = 18000 + (i % 60) * (i // 60 + 1) / 10
            cls.rows.append(f"{t:%Y-%m-%d %H:%M:00.000 %j} {x:.2f} 0 0 0\n")

    def parse(self, text):
        with TemporaryDirectory() as folder:
            path = Path(folder) / "fixture.min"
            path.write_text(text, encoding="ascii")
            return hourly_ranges(path)

    def test_ranges_cover_four_utc_days(self):
        values = self.parse(self.header + "".join(self.rows))
        self.assertEqual(values, [round(5.9 * h, 1) for h in range(1, 97)])

    def test_wrong_station_or_columns(self):
        for header in (self.header.replace("OTT |", "AAA |"), self.header.replace("OTTX", "OTTH")):
            with self.assertRaises(ValueError):
                self.parse(header + "".join(self.rows))

    def test_duplicate_missing_and_truncated(self):
        for rows in ([self.rows[0]] + self.rows, self.rows[1:], self.rows[:-1]):
            with self.assertRaises(ValueError):
                self.parse(self.header + "".join(rows))

    def test_invalid_northward_field(self):
        for value in ("88888.00", "99999.00", "nan", "inf"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.parse(self.header + "".join(self.rows).replace("18000.00", value, 1))
