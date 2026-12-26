-- Question 1: how typical are the site's 100 fragrances?
-- Ranks every perfume with at least 100 votes against the others, then looks up where our 100 land.
WITH ranked AS (
  SELECT id, votes, rating, longevity, sillage, value_score,
         100 * PERCENT_RANK() OVER (ORDER BY votes)       AS votes_pct,
         100 * PERCENT_RANK() OVER (ORDER BY rating)      AS rating_pct,
         100 * PERCENT_RANK() OVER (ORDER BY longevity)   AS longevity_pct,
         100 * PERCENT_RANK() OVER (ORDER BY value_score) AS value_pct
  FROM perfume
  WHERE votes >= 100 AND value_score IS NOT NULL
)
SELECT c.app_id, p.brand, p.name, p.votes, ROUND(p.rating, 2) AS rating,
       ROUND(r.votes_pct, 1)     AS votes_pct,
       ROUND(r.rating_pct, 1)    AS rating_pct,
       ROUND(r.longevity_pct, 1) AS longevity_pct,
       ROUND(r.value_pct, 1)     AS value_pct
FROM catalog c
JOIN perfume p     ON p.id = c.perfume_id
LEFT JOIN ranked r ON r.id = c.perfume_id
ORDER BY r.votes_pct DESC, c.app_id;
