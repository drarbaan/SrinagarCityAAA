import json
import tempfile
import unittest
from pathlib import Path

from srinagar_gis_to_ue import convert_geojson, convert_landmarks, latlon_to_ue_cm


class TestSrinagarGis(unittest.TestCase):
    def test_origin_is_zero(self) -> None:
        self.assertEqual(latlon_to_ue_cm(34.0747444, 74.8204443, 1585.0), (0.0, 0.0, 0.0))

    def test_landmarks_conversion(self) -> None:
        src = Path(__file__).with_name("srinagar_landmarks.json")
        res = convert_landmarks(src)
        by_id = {x["id"]: x for x in res["landmarks"]}
        self.assertEqual(len(by_id), 14)
        self.assertGreater(by_id["dal_lake"]["ue_m"]["x"], 4000.0)
        self.assertGreater(by_id["dal_lake"]["ue_m"]["y"], 4000.0)
        self.assertGreater(by_id["shankaracharya"]["ue_m"]["z"], 250.0)

    def test_geojson_conversion(self) -> None:
        sample = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "properties": {"highway": "secondary", "name": "Boulevard Road"},
                    "geometry": {"type": "LineString", "coordinates": [[74.87, 34.10], [74.88, 34.11]]},
                }
            ],
        }
        with tempfile.TemporaryDirectory() as tmp:
            inp = Path(tmp) / "roads.geojson"
            out = Path(tmp) / "ue_roads.json"
            inp.write_text(json.dumps(sample), encoding="utf-8")
            self.assertEqual(convert_geojson(inp, out), 1)
            loaded = json.loads(out.read_text(encoding="utf-8"))
            self.assertEqual(loaded["features"][0]["geometry_type"], "LineString")
            self.assertEqual(len(loaded["features"][0]["ue_cm_coordinates"]), 2)


if __name__ == "__main__":
    unittest.main()
