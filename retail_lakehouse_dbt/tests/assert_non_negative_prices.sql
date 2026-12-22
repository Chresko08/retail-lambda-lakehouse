-- Fails if any Silver clickstream record contains a negative price
SELECT
    event_id,
    price
FROM {{ ref('slv_clickstream') }}
WHERE price IS NOT NULL
  AND price < 0
