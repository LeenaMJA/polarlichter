"""Offline checks for the public star catalogue, separate from sighting data."""

import json
import unittest
from pathlib import Path

SITE = Path(__file__).resolve().parents[1] / "site"


class CatalogueTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = json.loads((SITE / "stars.json").read_text(encoding="utf-8"))

    def test_unique_stars_and_known_reference(self):
        stars = {row[0]: row[1:] for row in self.rows}
        self.assertEqual(len(stars), len(self.rows))
        self.assertEqual(len(stars), 2571)
        # Position in degrees, magnitude, B−V, proper name, light-years.
        self.assertEqual(stars[32349], [101.2872, -16.7161, -1.44, 0.009, "Sirius", 8.6])
        self.assertAlmostEqual(stars[11767][1], 89.26, places=2)  # Polaris

    def test_brightness_order_and_missing_values(self):
        # Light finder uses magnitude order to resolve ties.
        self.assertEqual(self.rows, sorted(self.rows, key=lambda s: (s[3], s[0])))
        self.assertTrue(any(row[-1] is None for row in self.rows))
        for key, ra, dec, mag, colour, name, distance in self.rows:
            self.assertNotEqual(key, 0)
            self.assertTrue(0 <= ra < 360 and -90 <= dec <= 90)
            self.assertLessEqual(mag, 5.4)
            self.assertTrue(distance is None or 0 < distance < 326156)
            self.assertTrue(name is None or isinstance(name, str))
            self.assertTrue(colour is None or isinstance(colour, (int, float)))
