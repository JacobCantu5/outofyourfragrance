-- Question 3, part two: do the site's four mood buttons fit how people wear those notes?
-- For each mood: perfumes with all three of its notes, compared with the average perfume. (src/lib/presets.js)
WITH mood (mood, note, setting) AS (
  VALUES ('Date Night',   'Vanilla',    'night'),  ('Date Night',   'Amber',     'night'),  ('Date Night',   'Jasmine', 'night'),
         ('Office Safe',  'Bergamot',   'day'),    ('Office Safe',  'Cedar',     'day'),    ('Office Safe',  'Musk',    'day'),
         ('Rainy Day',    'Sandalwood', 'autumn'), ('Rainy Day',    'Patchouli', 'autumn'), ('Rainy Day',    'Rose',    'autumn'),
         ('Summer Fresh', 'Bergamot',   'summer'), ('Summer Fresh', 'Jasmine',   'summer'), ('Summer Fresh', 'Musk',    'summer'),
         ('Summer Fresh', 'Bergamot',   'day'),    ('Summer Fresh', 'Jasmine',   'day'),    ('Summer Fresh', 'Musk',    'day')
),
share AS (
  SELECT id, 'summer' AS setting, 1.0 * summer / (spring + summer + autumn + winter) AS share
  FROM perfume WHERE votes >= 100 AND spring + summer + autumn + winter >= 50
  UNION ALL
  SELECT id, 'autumn', 1.0 * autumn / (spring + summer + autumn + winter)
  FROM perfume WHERE votes >= 100 AND spring + summer + autumn + winter >= 50
  UNION ALL
  SELECT id, 'day', 1.0 * day / (day + night) FROM perfume WHERE votes >= 100 AND day + night >= 50
  UNION ALL
  SELECT id, 'night', 1.0 * night / (day + night) FROM perfume WHERE votes >= 100 AND day + night >= 50
),
market AS (
  SELECT setting, AVG(share) AS market_share FROM share GROUP BY setting
),
full_match AS (
  SELECT m.mood, m.setting, x.perfume_id
  FROM mood m
  JOIN (SELECT DISTINCT perfume_id, note FROM perfume_note) x ON x.note = m.note
  GROUP BY m.mood, m.setting, x.perfume_id
  HAVING COUNT(*) = 3
)
SELECT f.mood, f.setting, COUNT(*) AS perfumes,
       ROUND(100 * AVG(s.share), 1)                   AS mood_share_pct,
       ROUND(100 * k.market_share, 1)                 AS market_share_pct,
       ROUND(100 * AVG(s.share) / k.market_share, 0)  AS setting_index
FROM full_match f
JOIN share s  ON s.id = f.perfume_id AND s.setting = f.setting
JOIN market k ON k.setting = f.setting
GROUP BY f.mood, f.setting
ORDER BY f.mood, f.setting;
