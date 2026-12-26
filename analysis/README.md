# What 57,000 perfumes say about scent

An SQL and Python analysis behind [outofyourfragrance](https://outofyourfragrance.vercel.app), a site that finds fragrances by their notes. The four questions were fixed before looking at any results.

**In short**
- The site's "find similar" ranking puts the perfume people say smells alike in its top 10 about 17% of the time, out of 56,943 perfumes. Showing the most popular perfumes instead manages 4.6%.
- Adding each perfume's main accords (its overall scent families) would raise that to 20.5%.
- Notes such as incense, vanilla and cinnamon go with higher ratings, but the difference is tiny: about 0.04 points out of 5.
- The site's 100 fragrances are among the most famous on the market, so its results describe popular perfumes, not perfumes in general.

## The data
The [Decant dataset](https://codeberg.org/decant/pages) collects community votes and note lists from Fragrantica: 57,273 perfumes with at least 20 votes each and 503,124 note records, as downloaded on 24 December 2026. The raw data is not stored here; `build_db.py` downloads it.

Cleaning is in [sql/00_clean.sql](sql/00_clean.sql), and every change is counted in [results/0_cleaning.csv](results/0_cleaning.csv). The main ones: 40,837 note records renamed so that one scent has one name ("Lavender Extract" is lavender), 562 value scores of 0 treated as missing because the scale starts at 1, and one perfume dated year 20 set to unknown.

## 1. How typical are the site's 100 fragrances?
![Where the site's 100 fragrances fall in the market](charts/1_catalog.png)

Not typical at all. The middle fragrance on the site is more popular than 99.7% of perfumes with 100 or more votes. Ratings and lasting power are somewhat above the middle of the market (68th percentile for both), while value for money is well below it (32nd).

[SQL](sql/01_catalog.sql) · [results](results/1_catalog.csv)

## 2. Which notes go with higher ratings?
![Notes with a clear difference in rating](charts/2_note_ratings.png)

Of the 40 most common notes, 18 show a clear difference: 14 go with higher ratings and 4 with lower ones. All of them are small. The largest, incense, is worth 0.04 points, while ratings typically vary by 0.27.

Simple averages overstate this. Perfumes with leather rate 0.07 points higher than those without, but only 0.02 once brand and the other factors are accounted for.

**Method:** a regression on 26,253 perfumes that compares perfumes within the same brand and allows for the other common notes, period, popularity, gender label and number of notes. Errors are grouped by brand, and the threshold is adjusted for testing 40 notes at once (Benjamini-Hochberg, 5%). All 18 differences keep their direction among the 8,201 perfumes with 500 or more votes.

[SQL](sql/02_note_ratings.sql) · [results](results/2_note_ratings.csv)

## 3. Which notes belong to which season?
![Leading notes for each season](charts/3_seasons.png)

People wear sea and water notes in summer, and chocolate, coffee and oud in winter. The site has four mood buttons, each loading three notes, so I checked them against the votes:

| Mood | Meant for | Share of votes for that setting | Average perfume |
|---|---|---|---|
| Rainy Day | Autumn | 32.0% | 26.5% |
| Date Night | Night | 43.4% | 37.4% |
| Office Safe | Day | 64.9% | 62.6% |
| Summer Fresh | Summer | 25.1% | 24.0% |

Rainy Day and Date Night fit well. Summer Fresh is barely more summery than average. Of the 18 notes the site offers, neroli is the most summery (22% above average), so it is the first one to try there.

[SQL for seasons](sql/03_seasons.sql) · [SQL for moods](sql/04_moods.sql) · [results](results/3_seasons.csv)

## 4. Does "find similar" agree with people?
![How often each method finds the lookalike](charts/4_similarity.png)

The site ranks perfumes by the notes they share. Rare notes count more, and a note counts less when it sits in another layer. To test that, I took 4,473 perfumes where voters strongly agree on one lookalike, ranked every other perfume, and checked where the lookalike landed.

- **It works far better than chance or popularity**, but it still misses the named perfume in its top 10 about five times out of six.
- **The two refinements don't help here.** Treating all notes equally, or ignoring layers, does just as well.
- **Accords do help:** plus 3.4 percentage points (95% interval 2.2 to 4.7).

**Method:** lookalikes were split in half, with no answer appearing in both halves. The accord share (60%) was chosen on one half, and every number shown comes from the other (2,275 pairs). Intervals redraw whole groups of pairs that share an answer. The Python version is tested to give the same scores as the site's own code.

[SQL](sql/05_lookalikes.sql) · [code](similarity.py) · [results](results/4_similarity.csv)

## Limits
- Voters chose which perfumes to rate, so this describes Fragrantica users, not all buyers.
- Question 2 shows what goes together, not what causes a high rating.
- Each perfume has only one "right" lookalike in the test, so other good suggestions count as misses. The dataset also never pairs perfumes from the same brand.
- Voters may have seen the note lists, and makers of lookalikes may copy them. Both would flatter any ranking based on notes.
- The test covers the whole market. The gain from accords has not been measured on the site's own 100 fragrances.

## Run it
Needs Python 3.15. From the project folder on Windows:
```
python -m venv analysis/.venv
analysis\.venv\Scripts\activate
pip install -r analysis/requirements.txt
python analysis/build_db.py                 # download and clean, a few seconds after the download
python analysis/analyze.py                  # answer the questions, about a minute
python analysis/charts.py                   # draw the charts
python -m unittest discover analysis        # 11 checks
```
[your_turn/](your_turn/) holds three practice queries on the same data. `python analysis/your_turn/check.py` marks them.

Built with Claude Code.
