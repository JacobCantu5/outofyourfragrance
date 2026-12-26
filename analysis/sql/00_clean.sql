-- Copies the downloaded data into clean tables. "raw" is the download, opened read-only.
-- note_names (old_name, new_name) and catalog (the 100 fragrances on the site) are loaded by build_db.py first.

CREATE TABLE perfume AS
SELECT p.id,
       TRIM(p.name)                                       AS name,
       b.name                                             AS brand,
       p.brand_id,
       CASE WHEN p.year >= 1500 THEN p.year END           AS year,         -- one perfume is dated year 20
       p.gender,
       p.rating_avg                                       AS rating,       -- 1 to 5
       p.vote_count                                       AS votes,
       p.longevity_avg                                    AS longevity,    -- 1 to 5
       NULLIF(p.sillage_avg, 0)                           AS sillage,      -- 1 to 4, so 0 means nobody voted
       NULLIF(p.price_value_avg, 0)                       AS value_score,  -- 1 to 5, same
       p.spring, p.summer, p.autumn, p.winter, p.day, p.night,
       p.clone_of_id                                      AS lookalike_id, -- what people most often say it smells like
       p.clone_score                                      AS lookalike_score
FROM raw.perfumes p
JOIN raw.brands b ON b.id = p.brand_id;

CREATE UNIQUE INDEX perfume_id ON perfume (id);
CREATE INDEX perfume_brand ON perfume (brand_id);

-- One name per note ("Lavender Extract" becomes "Lavender"). Merging can leave a note twice in one layer: keep the stronger vote.
CREATE TABLE perfume_note AS
SELECT x.perfume_id,
       COALESCE(r.new_name, n.name)                       AS note,
       CASE x.tier WHEN 0 THEN 'top' WHEN 1 THEN 'heart' WHEN 2 THEN 'base' ELSE 'unsorted' END AS layer,
       MAX(x.weight)                                      AS weight        -- 0 to 100, how strongly voters smell it
FROM raw.perfume_notes x
JOIN raw.notes n            ON n.id = x.note_id
LEFT JOIN note_names r      ON r.old_name = n.name
GROUP BY 1, 2, 3;

CREATE INDEX perfume_note_perfume ON perfume_note (perfume_id);
CREATE INDEX perfume_note_note    ON perfume_note (note, perfume_id);

CREATE TABLE perfume_accord AS
SELECT x.perfume_id, a.name AS accord, x.strength
FROM raw.perfume_accords x
JOIN raw.accords a ON a.id = x.accord_id;

-- What cleaning changed, so nothing is dropped silently.
CREATE TABLE cleaning_log AS
SELECT 'Perfumes kept' AS step, COUNT(*) AS n FROM perfume
UNION ALL SELECT 'Impossible years set to unknown', COUNT(*) FROM raw.perfumes WHERE year < 1500
UNION ALL SELECT 'Year already unknown', COUNT(*) FROM raw.perfumes WHERE year IS NULL
UNION ALL SELECT 'Value scores of 0 set to unknown', COUNT(*) FROM raw.perfumes WHERE price_value_avg = 0
UNION ALL SELECT 'Projection scores of 0 set to unknown', COUNT(*) FROM raw.perfumes WHERE sillage_avg = 0
UNION ALL SELECT 'Names with stray spaces trimmed', COUNT(*) FROM raw.perfumes WHERE name <> TRIM(name)
UNION ALL SELECT 'Note records renamed', COUNT(*) FROM raw.perfume_notes x JOIN raw.notes n ON n.id = x.note_id JOIN note_names r ON r.old_name = n.name
UNION ALL SELECT 'Repeated note records merged', (SELECT COUNT(*) FROM raw.perfume_notes) - (SELECT COUNT(*) FROM perfume_note)
UNION ALL SELECT 'Note records with no layer (kept)', COUNT(*) FROM raw.perfume_notes WHERE tier = 3
UNION ALL SELECT 'Perfumes that list no notes (kept)', COUNT(*) FROM perfume p WHERE NOT EXISTS (SELECT 1 FROM perfume_note n WHERE n.perfume_id = p.id)
UNION ALL SELECT 'Same brand and name more than once (kept, usually other years)', SUM(n) FROM (SELECT COUNT(*) AS n FROM perfume GROUP BY brand_id, LOWER(name) HAVING COUNT(*) > 1);
