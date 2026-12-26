-- Question 3: which notes do people wear in each season?
-- Every perfume counts equally: its votes become shares first, so a few famous perfumes can't decide the answer.
-- index 100 = as common as in the average perfume; 150 = half again as much.
WITH share AS (
  SELECT id,
         1.0 * spring / (spring + summer + autumn + winter) AS spring,
         1.0 * summer / (spring + summer + autumn + winter) AS summer,
         1.0 * autumn / (spring + summer + autumn + winter) AS autumn,
         1.0 * winter / (spring + summer + autumn + winter) AS winter
  FROM perfume
  WHERE votes >= 100 AND spring + summer + autumn + winter >= 50
),
long AS (
  SELECT id, 'spring' AS season, spring AS share FROM share
  UNION ALL SELECT id, 'summer', summer FROM share
  UNION ALL SELECT id, 'autumn', autumn FROM share
  UNION ALL SELECT id, 'winter', winter FROM share
),
market AS (
  SELECT season, AVG(share) AS market_share FROM long GROUP BY season
),
by_note AS (
  SELECT x.note, l.season, COUNT(*) AS perfumes, AVG(l.share) AS note_share
  FROM (SELECT DISTINCT perfume_id, note FROM perfume_note) x
  JOIN long l ON l.id = x.perfume_id
  GROUP BY x.note, l.season
  HAVING COUNT(*) >= 300
)
SELECT b.season, b.note, b.perfumes,
       ROUND(100 * b.note_share, 1)                  AS note_share_pct,
       ROUND(100 * m.market_share, 1)                AS market_share_pct,
       ROUND(100 * b.note_share / m.market_share, 0) AS season_index,
       RANK() OVER (PARTITION BY b.season ORDER BY b.note_share DESC) AS place
FROM by_note b
JOIN market m USING (season)
ORDER BY CASE b.season WHEN 'spring' THEN 1 WHEN 'summer' THEN 2 WHEN 'autumn' THEN 3 ELSE 4 END, place, b.note;
