-- Fails if any (event_date, product_id) grain has duplicate rows in Gold product metrics
SELECT
    event_date,
    product_id,
    COUNT(*) AS row_count
FROM {{ ref('gld_daily_product_metrics') }}
GROUP BY 1, 2
HAVING COUNT(*) > 1
