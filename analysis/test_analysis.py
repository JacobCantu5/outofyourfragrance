"""Checks on the analysis itself.

    python -m unittest discover analysis
"""
import json
import re
import shutil
import sqlite3
import subprocess
import sys
import unittest
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
from similarity import Notes, interval, rank_of_target, rarity, resample  # noqa: E402

ROOT = HERE.parent
DB = HERE / ".work/fragrance.db"


def catalog_notes():
    fragrances = json.loads((ROOT / "src/data/fragrances.json").read_text(encoding="utf-8"))
    rows = [(f["id"], n, layer) for f in fragrances for layer in ("top", "heart", "base") for n in f["notes"][layer]]
    return [f["id"] for f in fragrances], pd.DataFrame(rows, columns=["perfume_id", "note", "layer"]).drop_duplicates()


class Similarity(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "needs Node to run the site's own code")
    def test_scores_match_the_site(self):
        ids, table = catalog_notes()
        script = """import fs from "node:fs"; import { noteWeights, similarity } from "./src/lib/similar.js";
          const f = JSON.parse(fs.readFileSync("src/data/fragrances.json")), w = noteWeights(f);
          console.log(JSON.stringify(f.map((a) => f.map((b) => similarity(a, b, w).score))));"""
        done = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", check=True)
        mine = Notes(table, ids).score(np.arange(len(ids)))
        np.testing.assert_allclose(np.minimum(mine, 1), np.array(json.loads(done.stdout)), atol=1e-9)

    def test_note_shared_in_two_layers_counts_once(self):
        table = pd.DataFrame([(1, "Rose", "top"), (1, "Rose", "base"), (2, "Rose", "top"), (2, "Rose", "base"), (3, "Oud", "top")], columns=["perfume_id", "note", "layer"])
        notes = Notes(table, [1, 2, 3])
        np.testing.assert_allclose(notes.score(np.array([0]))[0], [1, 1, 0], atol=1e-12)
        self.assertGreater(rarity(notes.present)[notes.names.index("Oud")], rarity(notes.present)[notes.names.index("Rose")])

    def test_ranking_skips_own_brand_and_splits_ties(self):
        scores = np.array([[9.0, 8.0, 5.0, 5.0, 7.0, 1.0]])
        brand = np.array([1, 1, 2, 3, 4, 5])  # row 0 asks, row 1 is its own brand, row 2 is the answer
        self.assertEqual(rank_of_target(scores, np.array([0]), np.array([2]), brand)[0], 2.5)

    def test_interval_covers_the_average(self):
        values = np.random.default_rng(1).integers(0, 2, 400)
        low, high = interval(values, resample(np.arange(400), 500))
        self.assertTrue(low < values.mean() < high and high - low < 0.12)


class Sources(unittest.TestCase):
    def test_note_names_match_the_site(self):
        text = (ROOT / "scripts/fetch-votes.mjs").read_text(encoding="utf-8")
        block = re.search(r"const RENAME = \{(.*?)\n\};", text, re.S).group(1)
        site = {a or b: c for a, b, c in re.findall(r'(?:"([^"]+)"|(\w+)): "([^"]+)"', block)}
        mine = pd.read_csv(HERE / "note_names.csv")
        self.assertEqual(site, dict(zip(mine["old_name"], mine["new_name"])))

    def test_moods_match_the_site(self):
        presets = (ROOT / "src/lib/presets.js").read_text(encoding="utf-8")
        sql = (HERE / "sql/04_moods.sql").read_text(encoding="utf-8")
        site = set()
        for label, notes, season, time in re.findall(r'label: "([^"]+)", notes: \[([^\]]+)\], season: (\S+), time: (\S+),', presets):
            site |= {(label, n, s.strip('"')) for n in re.findall(r'"([^"]+)"', notes) for s in (season, time) if s != "null"}
        self.assertEqual(site, set(re.findall(r"\('([^']+)',\s*'([^']+)',\s*'([^']+)'\)", sql)))


@unittest.skipUnless(DB.exists(), "run build_db.py first")
class CleanData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(DB)

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def one(self, sql):
        return self.db.execute(sql).fetchone()[0]

    def test_every_site_fragrance_is_found(self):
        self.assertEqual(self.one("SELECT COUNT(*) FROM catalog JOIN perfume ON perfume.id = catalog.perfume_id"), 100)

    def test_site_votes_agree_with_the_dataset(self):
        votes = json.loads((ROOT / "src/data/performance.json").read_text(encoding="utf-8"))
        for app_id, rating, count in self.db.execute("SELECT app_id, rating, votes FROM catalog JOIN perfume ON perfume.id = perfume_id"):
            self.assertAlmostEqual(votes[app_id]["rating"], rating, delta=0.0051, msg=app_id)
            self.assertEqual(votes[app_id]["votes"], count, app_id)

    def test_values_are_in_range(self):
        self.assertEqual(self.one("SELECT COUNT(*) FROM perfume WHERE rating NOT BETWEEN 1 AND 5 OR longevity NOT BETWEEN 1 AND 5 OR sillage NOT BETWEEN 1 AND 4 OR value_score NOT BETWEEN 1 AND 5 OR year < 1500"), 0)

    def test_no_note_appears_twice_in_a_layer_or_under_an_old_name(self):
        self.assertEqual(self.one("SELECT COUNT(*) FROM (SELECT 1 FROM perfume_note GROUP BY perfume_id, note, layer HAVING COUNT(*) > 1)"), 0)
        self.assertEqual(self.one("SELECT COUNT(*) FROM perfume_note JOIN note_names ON old_name = note"), 0)

    def test_nothing_is_lost(self):
        self.assertEqual(self.one("SELECT COUNT(*) FROM perfume"), self.one("SELECT n FROM cleaning_log WHERE step = 'Perfumes kept'"))


if __name__ == "__main__":
    unittest.main()
