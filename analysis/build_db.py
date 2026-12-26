"""Step 1: download the data once, clean it with sql/00_clean.sql and save it as .work/fragrance.db.

    python analysis/build_db.py
"""
import csv
import gzip
import hashlib
import json
import sqlite3
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent
WORK = HERE / ".work"
RAW = ROOT / ".cache" / "votes" / "perfumes.db"  # shared with scripts/fetch-votes.mjs
DB = WORK / "fragrance.db"
URL = "https://codeberg.org/decant/pages/raw/branch/pages/perfumes.db.gz"
# The copy these results came from (24 December 2026). A newer download still works, but the numbers will differ.
SNAPSHOT = "ede5991afc77ea594399d6be90590d2fde962d857477a0c9a4b243594039391d"


def download():
    if RAW.exists():
        return
    print("downloading the dataset (about 15 MB)")
    RAW.parent.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(URL, headers={"User-Agent": "asset-fetcher/1.0"})
    with urllib.request.urlopen(request, timeout=120) as response:
        RAW.write_bytes(gzip.decompress(response.read()))


def load_catalog(db):
    """The site's 100 fragrances, linked to the big dataset by the source number saved with their votes."""
    fragrances = json.loads((ROOT / "src/data/fragrances.json").read_text(encoding="utf-8"))
    votes = json.loads((ROOT / "src/data/performance.json").read_text(encoding="utf-8"))
    db.execute("CREATE TABLE catalog (app_id TEXT PRIMARY KEY, perfume_id INTEGER UNIQUE NOT NULL, realm TEXT NOT NULL)")
    db.executemany("INSERT INTO catalog VALUES (?, ?, ?)", [(f["id"], votes[f["id"]]["source"], f["gender"]) for f in fragrances])


def load_note_names(db):
    with open(HERE / "note_names.csv", encoding="utf-8", newline="") as file:
        rows = [(r["old_name"], r["new_name"]) for r in csv.DictReader(file)]
    db.execute("CREATE TABLE note_names (old_name TEXT PRIMARY KEY, new_name TEXT NOT NULL)")
    db.executemany("INSERT INTO note_names VALUES (?, ?)", rows)


def build():
    download()
    if hashlib.sha256(RAW.read_bytes()).hexdigest() != SNAPSHOT:
        print("note: this is a different copy of the dataset from the one in the report, so numbers will differ")
    WORK.mkdir(exist_ok=True)
    DB.unlink(missing_ok=True)
    db = sqlite3.connect(DB, uri=True)
    db.execute("ATTACH DATABASE ? AS raw", (RAW.as_uri() + "?mode=ro",))
    load_catalog(db)
    load_note_names(db)
    db.executescript((HERE / "sql/00_clean.sql").read_text(encoding="utf-8"))
    db.commit()
    for step, n in db.execute("SELECT step, n FROM cleaning_log"):
        print(f"{n:>8,}  {step}")
    db.close()


if __name__ == "__main__":
    build()
