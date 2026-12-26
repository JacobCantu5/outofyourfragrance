-- Question 4: the answer key for testing "find similar".
-- People vote that one perfume smells like another. Keep only pairs with strong agreement and enough votes on both sides.
-- lookalike_score is the low end of the likely range of agreement, so 0.6 means "at least about 60% agree".
SELECT p.id, p.brand AS brand, p.name AS name,
       o.id AS target_id, o.brand AS target_brand, o.name AS target_name,
       ROUND(p.lookalike_score, 3) AS agreement
FROM perfume p
JOIN perfume o ON o.id = p.lookalike_id
WHERE p.lookalike_score >= 0.6
  AND p.votes >= 100 AND o.votes >= 100
  AND EXISTS (SELECT 1 FROM perfume_note n WHERE n.perfume_id = p.id)
  AND EXISTS (SELECT 1 FROM perfume_note n WHERE n.perfume_id = o.id)
ORDER BY p.id;
