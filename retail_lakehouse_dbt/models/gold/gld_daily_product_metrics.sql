{{ config(
    materialized='table',
    partition_by={
      "field": "event_date",
      "data_type": "date",
      "granularity": "day"
    },
    cluster_by=['event_date', 'product_id']
) }}

WITH daily_events AS (
    SELECT
        DATE(event_timestamp) AS event_date,
        product_id,
        COUNT(CASE WHEN event_type = 'product_view' THEN 1 END) AS total_views,
        COUNT(CASE WHEN event_type = 'add_to_cart' THEN 1 END) AS total_cart_adds,
        COUNT(CASE WHEN event_type = 'checkout' THEN 1 END) AS total_checkouts,
        COUNT(CASE WHEN event_type = 'purchase' THEN 1 END) AS total_purchases,
        SUM(CASE WHEN event_type = 'purchase' THEN COALESCE(price, 0) ELSE 0 END) AS total_revenue
    FROM {{ ref('slv_clickstream') }}
    WHERE product_id IS NOT NULL
    GROUP BY 1, 2
)

SELECT
    event_date,
    product_id,
    total_views,
    total_cart_adds,
    total_checkouts,
    total_purchases,
    total_revenue,
    -- Calculate conversion rates safely (avoiding divide-by-zero)
    SAFE_DIVIDE(total_purchases, total_views) AS view_to_purchase_rate,
    SAFE_DIVIDE(total_purchases, total_cart_adds) AS cart_to_purchase_rate
FROM daily_events
