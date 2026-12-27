"""Step 3: draw the charts in the report from results/*.csv.

    python analysis/charts.py
"""
from pathlib import Path

import matplotlib
import numpy as np
import pandas as pd

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

HERE = Path(__file__).parent
BLUE, ORANGE, PALE, INK, SOFT, GRID = "#257de0", "#f47230", "#b6d5f8", "#191919", "#666666", "#e4e4e4"
plt.rcParams.update({"font.family": ["Segoe UI", "DejaVu Sans"], "font.size": 10.5, "text.color": INK, "axes.labelcolor": SOFT, "xtick.color": SOFT, "ytick.color": INK,
                     "axes.edgecolor": GRID, "axes.spines.top": False, "axes.spines.right": False, "axes.spines.left": False, "axes.axisbelow": True})


def read(name):
    return pd.read_csv(HERE / "results" / f"{name}.csv")


def finish(fig, name, title, note):
    height = fig.get_figheight()
    fig.text(0.02, 1 - 0.16 / height, title, fontsize=14, fontweight="bold", va="top")
    fig.text(0.02, 1 - 0.5 / height, note, fontsize=10, color=SOFT, va="top", linespacing=1.4)
    fig.savefig(HERE / "charts" / f"{name}.png", dpi=160, facecolor="white", metadata={"Software": None})
    plt.close(fig)


def catalog():
    data = read("1_catalog")
    rows = [("votes_pct", "Popularity"), ("longevity_pct", "Lasting power"), ("rating_pct", "Rating"), ("value_pct", "Value for money")]
    fig, ax = plt.subplots(figsize=(8.4, 4.2))
    fig.subplots_adjust(left=0.18, right=0.96, top=0.72, bottom=0.15)
    rng = np.random.default_rng(3)
    for y, (column, _) in enumerate(rows):
        ax.scatter(data[column], y + rng.uniform(-0.2, 0.2, len(data)), s=26, color=BLUE, alpha=0.35, edgecolor="white", linewidth=0.6)
        middle = data[column].median()
        ax.plot([middle, middle], [y - 0.32, y + 0.32], color=INK, linewidth=2)
        ax.text(middle, y - 0.36, f"{middle:.0f}" if middle < 99 else f"{middle:.1f}", ha="center", va="bottom", fontweight="bold")
    ax.axvline(50, color=SOFT, linewidth=1, linestyle=(0, (4, 3)), zorder=0)
    ax.set_yticks(range(len(rows)), [label for _, label in rows])
    ax.set_ylim(len(rows) - 0.5, -0.75)
    ax.set_xlim(-1, 103)
    ax.set_xlabel("Percentile among 26,000 perfumes with 100 or more votes (dashed line: the middle of the market)")
    ax.tick_params(length=0)
    finish(fig, "1_catalog", "The site's 250 fragrances are famous, not typical", "Each dot is one fragrance on the site. The black line marks the middle of the 250.")


def ratings():
    data = read("2_note_ratings")
    data = data[data["clear"]].sort_values("effect")
    y = np.arange(len(data))
    color = np.where(data["effect"] > 0, BLUE, ORANGE)
    fig, ax = plt.subplots(figsize=(8.4, 6.6))
    fig.subplots_adjust(left=0.18, right=0.95, top=0.83, bottom=0.1)
    ax.hlines(y, data["low"], data["high"], color=color, linewidth=2)
    ax.scatter(data["effect"], y, s=52, color=color, edgecolor="white", linewidth=1.2, zorder=3)
    ax.axvline(0, color=SOFT, linewidth=1)
    ax.set_yticks(y, data["note"])
    ax.xaxis.grid(True, color=GRID, linewidth=0.8)
    ax.set_xlabel("Difference in rating, in points on a 5-point scale (line: 95% interval)")
    ax.tick_params(length=0)
    finish(fig, "2_note_ratings", "Warm, resinous notes go with slightly higher ratings", "Compared within a brand, allowing for other common notes, age, popularity, gender label and number of notes.\nOnly the notes with a clear difference, out of 40 tested.")


def seasons():
    data = read("3_seasons")
    names = ["spring", "summer", "autumn", "winter"]
    fig, axes = plt.subplots(1, 4, figsize=(10.4, 3.7))
    fig.subplots_adjust(left=0.105, right=0.965, top=0.7, bottom=0.07, wspace=0.95)
    for ax, season in zip(axes, names):
        part = data[data["season"] == season].nsmallest(6, "place", keep="first").iloc[::-1]
        ax.barh(part["note"], part["season_index"] - 100, height=0.6, color=BLUE)
        for y, value in enumerate(part["season_index"]):
            ax.text(value - 100 + 2, y, f"+{value - 100:.0f}%", va="center", color=INK)
        ax.set_xlim(0, 100)
        ax.set_xticks([])
        ax.spines["bottom"].set_visible(False)
        ax.axvline(0, color=SOFT, linewidth=1)
        ax.tick_params(length=0)
        ax.set_title(season.capitalize(), loc="left", fontsize=11.5, fontweight="bold")
    finish(fig, "3_seasons", "Water and fruit for summer, cocoa, coffee and oud for winter", "How much larger the season's share of votes is for perfumes with the note than for the average perfume.")


def similarity():
    data = read("4_similarity")
    labels = {"Notes and accords": "Notes and main accords", "Site": "The site's ranking", "Site without rarity": "Site, all notes equal", "Site without layers": "Site, ignoring layers",
              "Accords only": "Main accords only", "Most popular first": "Most popular first"}
    data = data.set_index("method").loc[list(labels)[::-1]]
    y = np.arange(len(data))
    fig, ax = plt.subplots(figsize=(8.4, 4.3))
    fig.subplots_adjust(left=0.25, right=0.93, top=0.76, bottom=0.14)
    ax.barh(y, 100 * data["hit_10"], height=0.58, color=[BLUE if name in ("Site", "Notes and accords") else PALE for name in data.index])
    ax.hlines(y, 100 * data["low"], 100 * data["high"], color=INK, linewidth=1.4)
    for i, (value, high) in enumerate(zip(data["hit_10"], data["high"])):
        ax.text(100 * high + 0.5, i, f"{100 * value:.1f}%", va="center", fontweight="bold")
    ax.set_yticks(y, [labels[name] for name in data.index])
    ax.set_xlim(0, 27)
    ax.xaxis.grid(True, color=GRID, linewidth=0.8)
    ax.xaxis.set_major_formatter(lambda v, _: f"{v:.0f}%")
    ax.set_xlabel("Found in the top 10 out of 56,943 perfumes (line: 95% interval)")
    ax.tick_params(length=0)
    finish(fig, "4_similarity", "Adding accords finds more real lookalikes", "How often each method puts the perfume people say smells alike in its first 10.\n2,275 test pairs, none used for tuning.")


if __name__ == "__main__":
    (HERE / "charts").mkdir(exist_ok=True)
    for draw in (catalog, ratings, seasons, similarity):
        draw()
    print("4 charts drawn")
