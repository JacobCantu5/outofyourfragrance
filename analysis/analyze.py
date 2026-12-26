"""Step 2: answer the four questions. Writes results/*.csv; charts.py draws them.

    python analysis/analyze.py
"""
import json
import sqlite3
from pathlib import Path

import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy import sparse
from statsmodels.stats.multitest import multipletests

from similarity import Notes, cosine, hit_rate, interval, rank_of_target, resample

HERE = Path(__file__).parent
RESULTS = HERE / "results"


def query(db, name):
    return pd.read_sql_query((HERE / "sql" / f"{name}.sql").read_text(encoding="utf-8"), db)


def save(table, name):
    table.to_csv(RESULTS / f"{name}.csv", index=False, lineterminator="\n")


def note_effects(db, top, min_votes=100):
    """Question 2: what a note goes with in rating points, comparing perfumes of the same brand,
    with the same other common notes and similar age, popularity, gender label and number of notes."""
    p = pd.read_sql_query("SELECT id, brand_id, rating, votes, year, gender FROM perfume WHERE votes >= ? ORDER BY id", db, params=[min_votes])
    notes = pd.read_sql_query("SELECT DISTINCT perfume_id AS id, note FROM perfume_note", db)
    p = p.merge(notes.groupby("id").size().rename("note_count"), left_on="id", right_index=True)
    has = pd.crosstab(notes["id"], notes["note"])[top].reindex(p["id"], fill_value=0).astype(float)
    x = has.reset_index(drop=True)
    p = p.reset_index(drop=True)
    x["log_votes"] = np.log10(p["votes"])
    x["note_count"] = p["note_count"].astype(float)
    x["male"], x["female"] = (p["gender"] == "male").astype(float), (p["gender"] == "female").astype(float)
    period = pd.cut(p["year"], [0, 1989, 1999, 2009, 2014, 2019, 2100], labels=["to1989", "1990s", "2000s", "2010to14", "2015to19", "2020on"]).astype(object).fillna("unknown")
    x = x.join(pd.get_dummies(period, dtype=float).drop(columns="2020on"))
    # Taking away each brand's average leaves only differences within a brand.
    x_in = x - x.groupby(p["brand_id"]).transform("mean")
    y_in = p["rating"] - p.groupby("brand_id")["rating"].transform("mean")
    fit = sm.OLS(y_in, x_in).fit(cov_type="cluster", cov_kwds={"groups": p["brand_id"]})
    low_high = fit.conf_int().loc[top]
    out = pd.DataFrame({"note": top, "perfumes": has.sum().astype(int).to_numpy(), "effect": fit.params[top].to_numpy(),
                        "low": low_high[0].to_numpy(), "high": low_high[1].to_numpy(), "p": fit.pvalues[top].to_numpy()})
    out["clear"] = multipletests(out["p"], alpha=0.05, method="fdr_bh")[0]  # 40 notes tested at once
    info = {"perfumes": len(p), "brands": int(p["brand_id"].nunique()), "rating_sd": float(p["rating"].std())}
    return out.sort_values("effect", ascending=False), info


def similarity_test(db, pairs):
    """Question 4: for each perfume, rank all the others and see where the one people named lands."""
    ids = pd.read_sql_query("SELECT DISTINCT perfume_id AS id FROM perfume_note ORDER BY 1", db)["id"]
    p = pd.read_sql_query("SELECT id, brand_id, votes FROM perfume", db).set_index("id").loc[ids]
    notes = Notes(pd.read_sql_query("SELECT perfume_id, note, layer FROM perfume_note", db), ids)
    accords = pd.read_sql_query("SELECT perfume_id, accord, strength FROM perfume_accord", db)
    accords = accords[accords["perfume_id"].isin(ids)]
    index, brand = pd.Index(ids), p["brand_id"].to_numpy()
    columns, _ = pd.factorize(accords["accord"], sort=True)
    accord = cosine(sparse.csr_matrix((accords["strength"].astype(float), (index.get_indexer(accords["perfume_id"]), columns)), shape=(len(ids), columns.max() + 1)))
    rows, targets = index.get_indexer(pairs["id"]), index.get_indexer(pairs["target_id"])
    # All pairs with the same answer go to the same half, so the test half holds only answers never used for tuning.
    answers = np.sort(pairs["target_id"].unique())
    tuning = np.isin(pairs["target_id"], np.random.default_rng(7).permutation(answers)[: len(answers) // 2])
    same_weight, votes = np.ones(len(notes.names)), p["votes"].to_numpy(float)
    blends = [0.2, 0.4, 0.6, 0.8]
    ranks = {}
    for start in range(0, len(rows), 250):
        cut = slice(start, start + 250)
        r, t = rows[cut], targets[cut]
        site, scent = notes.score(r), (accord[r] @ accord.T).toarray()
        scores = {"Most popular first": np.broadcast_to(votes, site.shape), "Accords only": scent, "Site": site,
                  "Site without rarity": notes.score(r, same_weight), "Site without layers": notes.score(r, elsewhere=1.0)}
        scores |= {f"blend {b}": b * scent + (1 - b) * site for b in blends}
        for name, s in scores.items():
            ranks.setdefault(name, []).append(rank_of_target(s, r, t, brand))
    ranks = {name: np.concatenate(r) for name, r in ranks.items()}
    best = max(blends, key=lambda b: hit_rate(ranks[f"blend {b}"][tuning]))
    ranks["Notes and accords"] = ranks[f"blend {best}"]
    held = ~tuning
    draws = resample(pairs["target_id"][held])
    site_hits = ranks["Site"][held] <= 10
    lines = []
    for name in ["Most popular first", "Accords only", "Site without rarity", "Site without layers", "Site", "Notes and accords"]:
        r = ranks[name][held]
        hits = r <= 10
        low, high = interval(hits, draws)
        d_low, d_high = interval(hits.astype(float) - site_hits, draws)
        lines.append({"method": name, "hit_10": hits.mean(), "low": low, "high": high, "hit_1": hit_rate(r, 1), "hit_100": hit_rate(r, 100), "median_place": np.median(r),
                      "vs_site": hits.mean() - site_hits.mean(), "vs_site_low": d_low, "vs_site_high": d_high})
    info = {"candidates": len(ids), "pairs": len(pairs), "tuning_pairs": int(tuning.sum()), "test_pairs": int(held.sum()), "test_answers": int(pairs["target_id"][held].nunique()),
            "accord_share": best, "tuning_hit_10": {str(b): hit_rate(ranks[f"blend {b}"][tuning]) for b in blends}, "chance_hit_10": 10 / len(ids)}
    return pd.DataFrame(lines), info


def main():
    RESULTS.mkdir(exist_ok=True)
    db = sqlite3.connect(HERE / ".work/fragrance.db")
    facts = {}
    save(pd.read_sql_query("SELECT * FROM cleaning_log", db), "0_cleaning")

    catalog = query(db, "01_catalog")
    save(catalog, "1_catalog")
    columns = ["votes_pct", "rating_pct", "longevity_pct", "value_pct"]
    facts["catalog"] = {"matched": int(catalog["votes_pct"].notna().sum()), "median": catalog[columns].median().to_dict(), "lowest_votes_pct": float(catalog["votes_pct"].min())}

    raw = query(db, "02_note_ratings")
    effects, facts["ratings"] = note_effects(db, raw["note"].tolist())
    # Does it hold among better-known perfumes, whose ratings are steadier?
    known, info = note_effects(db, raw["note"].tolist(), min_votes=500)
    both = effects.merge(known[["note", "effect"]].rename(columns={"effect": "effect_500_votes"}), on="note")
    sure = both[both["clear"]]
    facts["ratings"] |= {"clear_notes": len(sure), "perfumes_500_votes": info["perfumes"], "same_direction_500_votes": int((np.sign(sure["effect"]) == np.sign(sure["effect_500_votes"])).sum()),
                         "correlation_500_votes": float(both["effect"].corr(both["effect_500_votes"]))}
    save(both.merge(raw[["note", "raw_gap"]], on="note").round(4), "2_note_ratings")

    save(query(db, "03_seasons"), "3_seasons")
    save(query(db, "04_moods"), "3_moods")

    methods, facts["similarity"] = similarity_test(db, query(db, "05_lookalikes"))
    save(methods.round(4), "4_similarity")

    (RESULTS / "facts.json").write_text(json.dumps(facts, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps(facts, indent=2))


if __name__ == "__main__":
    main()
