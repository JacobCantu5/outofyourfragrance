"""Checks your answers without showing the solutions.

    python analysis/your_turn/check.py
"""
import hashlib
import json
import re
import sqlite3
from pathlib import Path

HERE = Path(__file__).parent
DB = HERE.parent / ".work/fragrance.db"


def fingerprint(rows):
    text = json.dumps([[round(float(v), 2) if isinstance(v, (int, float)) else v for v in row] for row in rows])
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def check(db, sql, answer):
    if not re.sub(r"--.*", "", sql).strip():
        return "not started"
    try:
        cursor = db.execute(sql)
        rows = cursor.fetchall()
    except sqlite3.Error as error:
        return f"SQL error: {error}"
    columns = [c[0] for c in cursor.description or []]
    if columns != answer["columns"]:
        return f"columns should be {', '.join(answer['columns'])}; yours are {', '.join(columns)}"
    if len(rows) != answer["rows"]:
        return f"should give {answer['rows']} rows; yours gives {len(rows)}"
    if fingerprint(rows) == answer["fingerprint"]:
        return "correct"
    if fingerprint(sorted(rows, key=str)) == answer["any_order"]:
        return "right rows, wrong order"
    return "right shape, but some values differ. Read the hints in the file again"


def main():
    if not DB.exists():
        raise SystemExit("run python analysis/build_db.py first")
    db = sqlite3.connect(DB.as_uri() + "?mode=ro", uri=True)
    for name, answer in json.loads((HERE / "answers.json").read_text(encoding="utf-8")).items():
        print(f"{name}: {check(db, (HERE / name).read_text(encoding='utf-8'), answer)}")


if __name__ == "__main__":
    main()
