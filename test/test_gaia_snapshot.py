import importlib.util
from pathlib import Path
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "refresh-gaia-snapshot.py"
SPEC = importlib.util.spec_from_file_location("refresh_gaia_snapshot", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class GaiaSnapshotPayloadTests(unittest.TestCase):
    def test_converts_esa_metadata_and_array_rows(self):
        payload = {
            "metadata": [
                {"name": "source_id", "datatype": "long"},
                {"name": "ra", "datatype": "double"},
                {"name": "dec", "datatype": "double"},
            ],
            "data": [
                [123456789, 12.5, -30.25],
                [987654321, 200.1, 42.3],
            ],
        }

        rows = MODULE.rows_from_tap_payload(payload)
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0]["source_id"], 123456789)
        self.assertEqual(rows[1]["dec"], 42.3)

    def test_rejects_unknown_response_shape(self):
        with self.assertRaises(RuntimeError):
            MODULE.rows_from_tap_payload({"rows": []})

    def test_accepts_named_rows_for_compatible_services(self):
        rows = MODULE.rows_from_tap_payload([{"source_id": "x", "ra": 1}])
        self.assertEqual(rows[0]["source_id"], "x")


if __name__ == "__main__":
    unittest.main()
