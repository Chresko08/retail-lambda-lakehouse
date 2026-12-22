{{ config(
    materialized='incremental',
    unique_key='event_id',
    partition_by={
      "field": "event_timestamp",
      "data_type": "timestamp",
      "granularity": "day"
    },
    cluster_by=['event_type', 'user_id']
) }}

WITH filtered_bronze AS (
    SELECT
        event_id,
        session_id,
        user_id,
        event_timestamp,
        event_type,
        product_id,
        CAST(price AS NUMERIC) AS price,
        device_type,
        traffic_source,
        ingested_at
    FROM {{ source('ecommerce_bronze', 'bronze_clickstream') }}
    WHERE event_timestamp IS NOT NULL
      AND event_id IS NOT NULL
    {% if is_incremental() %}
      -- Pushdown incremental filter BEFORE windowing to avoid full-table scans on Bronze
      AND ingested_at > (
          SELECT COALESCE(MAX(ingested_at), TIMESTAMP('1970-01-01 00:00:00 UTC'))
          FROM {{ this }}
      )
    {% endif %}
)

SELECT
    event_id,
    session_id,
    user_id,
    event_timestamp,
    event_type,
    product_id,
    price,
    device_type,
    traffic_source,
    ingested_at
FROM filtered_bronze
-- Exactly-once deduplication within batch (paired with dbt unique_key MERGE across batches)
QUALIFY ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY ingested_at DESC) = 1
