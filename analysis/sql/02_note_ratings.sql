-- Question 2, first look: the average rating of perfumes with each note, next to perfumes without it.
-- This is only a raw gap. Expensive brands use some notes more and are rated differently, so analyze.py accounts for that.
WITH pool AS (
  SELECT id, rating FROM perfume WHERE votes >= 100
),
market AS (
  SELECT COUNT(*) AS n, SUM(rating) AS total FROM pool
),
with_note AS (
  SELECT x.note, COUNT(*) AS n, SUM(pool.rating) AS total
  FROM (SELECT DISTINCT perfume_id, note FROM perfume_note) x
  JOIN pool ON pool.id = x.perfume_id
  GROUP BY x.note
)
SELECT w.note,
       w.n                                                        AS perfumes,
       ROUND(w.total / w.n, 3)                                    AS rating_with,
       ROUND((m.total - w.total) / (m.n - w.n), 3)                AS rating_without,
       ROUND(w.total / w.n - (m.total - w.total) / (m.n - w.n), 3) AS raw_gap
FROM with_note w
CROSS JOIN market m
ORDER BY w.n DESC, w.note
LIMIT 40;
