export const REPO_URL = 'https://github.com/Chresko08/retail-lambda-lakehouse';

export interface PipelineMetrics {
  bronzeEvents: number;
  dlqQuarantined: number;
  realtimeWindows: number;
  silverDeduplicated: number;
  duplicatesRemoved: number;
  goldProductRows: number;
  goldRfmCustomers: number;
  totalRevenue: number;
  dbtTestsPassed: number;
  pytestTestsPassed: number;
}

// Exact verified counts from live GCP E2E execution in retail-lambda-lakehouse (2026-12-22)
export const VERIFIED_METRICS: PipelineMetrics = {
  bronzeEvents: 4571,
  dlqQuarantined: 13,
  realtimeWindows: 682,
  silverDeduplicated: 4554,
  duplicatesRemoved: 17,
  goldProductRows: 2389,
  goldRfmCustomers: 215,
  totalRevenue: 44993.46,
  dbtTestsPassed: 15,
  pytestTestsPassed: 7,
};

export type PathFilter = 'all' | 'speed' | 'batch';

export interface ArchNode {
  id: string;
  layer: 'Ingestion' | 'Speed Layer' | 'Bronze' | 'Silver' | 'Batch Layer' | 'Gold' | 'Orchestration';
  path: 'speed' | 'batch' | 'shared';
  title: string;
  shortTitle: string;
  service: string;
  summary: string;
  finopsNote: string;
  iamNote: string;
  codeTitle: string;
  codeSnippet: string;
  metricsBadge: string;
}

export const ARCH_NODES: ArchNode[] = [
  {
    id: 'pubsub',
    layer: 'Ingestion',
    path: 'speed',
    title: 'Omnichannel Event Broker',
    shortTitle: 'Cloud Pub/Sub',
    service: 'Google Cloud Pub/Sub',
    summary:
      'Decouples high-velocity clickstream producers from downstream processors with durable at-least-once delivery and pull subscriptions (`ecommerce-clickstream-sub`).',
    finopsNote: 'Pay-per-GiB ingested; zero idle broker VMs to maintain.',
    iamNote: 'Producer SA limited to roles/pubsub.publisher; Dataflow SA scoped to roles/pubsub.subscriber.',
    metricsBadge: '250 Chaos Batch Events',
    codeTitle: 'streaming/stream_generator.py',
    codeSnippet: `publisher = pubsub_v1.PublisherClient()
topic_path = publisher.topic_path(args.project_id, args.topic)

# Verified E2E Chaos Batch:
# 220 valid (19 late by 5-15m), 17 duplicate replays, 13 malformed
future = publisher.publish(topic_path, data_str.encode("utf-8"))
futures.append(future)`,
  },
  {
    id: 'dataflow',
    layer: 'Speed Layer',
    path: 'speed',
    title: 'Watermark, DLQ & 1-Min Windows',
    shortTitle: 'Cloud Dataflow',
    service: 'Cloud Dataflow (Apache Beam 2.76)',
    summary:
      'Validates schema & non-negative price bounds, routes malformed payloads to BigQuery DLQ via TaggedOutput, writes raw Bronze via Storage Write API, and computes 1-minute fixed windows with 16-minute allowed lateness.',
    finopsNote: 'Autoscaling workers capped via --max_num_workers=2; Storage Write API cuts streaming insert cost by ~50%.',
    iamNote: 'Dedicated Dataflow worker SA with write-only access to ecommerce_bronze.',
    metricsBadge: '16m Allowed Lateness',
    codeTitle: 'streaming/clickstream_dataflow.py',
    codeSnippet: `parsed_stream = raw_stream | "Parse & Validate" >> beam.ParDo(
    ValidateAndParseEvents()
).with_outputs("dead_letter", main="valid")

(
    parsed_stream.valid
    | "Apply Fixed 1-Min Windows" >> beam.WindowInto(
        window.FixedWindows(60),
        trigger=AfterWatermark(late=AfterCount(1)),
        allowed_lateness=960,
        accumulation_mode=AccumulationMode.ACCUMULATING,
    )
    | "Sum Counts by Type" >> beam.CombinePerKey(sum)
)`,
  },
  {
    id: 'bronze',
    layer: 'Bronze',
    path: 'shared',
    title: 'Immutable Raw + Dead Letter Queue',
    shortTitle: 'BQ Bronze + DLQ',
    service: 'BigQuery (ecommerce_bronze)',
    summary:
      'Stores 4,571 raw clickstream events (daily partitioned by event_timestamp, clustered by event_type & user_id), 13 quarantined malformed records in deadletter_clickstream, and 682 1-minute telemetry windows.',
    finopsNote: 'Time partitioning + clustering prunes scanned bytes on every downstream incremental dbt read.',
    iamNote: 'Shielded from BI/analysts; only Dataflow and dbt service accounts hold read/write grants.',
    metricsBadge: '4,571 Raw • 13 DLQ',
    codeTitle: 'streaming/clickstream_dataflow.py — Bronze BQ Spec',
    codeSnippet: `bronze_bq_params = {
    "timePartitioning": {"type": "DAY", "field": "event_timestamp"},
    "clustering": {"fields": ["event_type", "user_id"]},
}

parsed_stream.valid | "Write Bronze Events" >> beam.io.WriteToBigQuery(
    table=f"{project_id}:ecommerce_bronze.bronze_clickstream",
    additional_bq_parameters=bronze_bq_params,
    method=beam.io.WriteToBigQuery.Method.STORAGE_WRITE_API,
)`,
  },
  {
    id: 'silver',
    layer: 'Silver',
    path: 'batch',
    title: 'Incremental Deduplicated Clickstream',
    shortTitle: 'dbt Silver',
    service: 'dbt Core + BigQuery (ecommerce_silver)',
    summary:
      'Enforces exactly-once semantics over Pub/Sub at-least-once delivery by pushing the incremental watermark filter into Bronze before applying QUALIFY ROW_NUMBER() and dbt unique_key MERGE (4,571 → 4,554 unique rows).',
    finopsNote: 'Incremental pushdown avoids full-table scans on Bronze history (only 797 KiB scanned on live MERGE).',
    iamNote: 'Strict schema & singular SQL contracts (not_null, unique, accepted_values, non-negative price).',
    metricsBadge: '17 Dupes Removed • 15/15 Tests',
    codeTitle: 'retail_lakehouse_dbt/models/silver/slv_clickstream.sql',
    codeSnippet: `WITH filtered_bronze AS (
    SELECT * FROM {{ source('ecommerce_bronze', 'bronze_clickstream') }}
    WHERE event_timestamp IS NOT NULL AND event_id IS NOT NULL
    {% if is_incremental() %}
      AND ingested_at > (
          SELECT COALESCE(MAX(ingested_at), TIMESTAMP('1970-01-01 00:00:00 UTC'))
          FROM {{ this }}
      )
    {% endif %}
)
SELECT * FROM filtered_bronze
QUALIFY ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY ingested_at DESC) = 1`,
  },
  {
    id: 'dataproc',
    layer: 'Batch Layer',
    path: 'batch',
    title: 'Ephemeral PySpark RFM Engine',
    shortTitle: 'Dataproc PySpark',
    service: 'Cloud Dataproc + PySpark',
    summary:
      'Reads cleansed Silver data in parallel via BigQuery Storage Read API, computes Recency, Frequency, Monetary quintiles (1–5 ntile), and classifies 215 buyers into 5 active lifecycle segments.',
    finopsNote: 'Ephemeral cluster spun up per DAG run and torn down unconditionally via trigger_rule="all_done".',
    iamNote: 'Dataproc SA granted Storage Read on Silver and schema-safe overwrite on Gold RFM mart.',
    metricsBadge: '215 Buyers • 5 Segments',
    codeTitle: 'batch/pyspark_rfm_engine.py',
    codeSnippet: `scored_rfm = (
    base_rfm
    .withColumn("recency_score", ntile(5).over(Window.orderBy(col("recency_days").desc())))
    .withColumn("frequency_score", ntile(5).over(Window.orderBy(col("frequency_count").asc())))
    .withColumn("monetary_score", ntile(5).over(Window.orderBy(col("monetary_value").asc())))
    .withColumn("customer_segment",
        when((col("recency_score") >= 4) & (col("frequency_score") >= 4) & (col("monetary_score") >= 4), lit("Champions"))
        .when((col("recency_score") >= 3) & (col("frequency_score") >= 3), lit("Loyal Customers"))
        .when((col("recency_score") <= 2) & (col("monetary_score") >= 4), lit("At Risk"))
        .otherwise(lit("Hibernating"))
    )
)`,
  },
  {
    id: 'gold',
    layer: 'Gold',
    path: 'batch',
    title: 'Executive RFM & Product Funnel Marts',
    shortTitle: 'BQ Gold Marts',
    service: 'BigQuery (ecommerce_gold)',
    summary:
      'Delivers BI-ready datamarts: gld_customer_rfm (215 scored buyers with LTV & churn risk) and gld_daily_product_metrics (2,389 partitioned SKU-day funnel rows with SAFE_DIVIDE conversion rates).',
    finopsNote: 'Partitioned by event_date (DAY) and clustered by (event_date, product_id) for sub-second BI queries.',
    iamNote: 'BI & analyst roles receive read-only IAM strictly scoped to ecommerce_gold — Bronze & Silver stay shielded.',
    metricsBadge: '2,389 SKU-Days • 215 RFM',
    codeTitle: 'retail_lakehouse_dbt/models/gold/gld_daily_product_metrics.sql',
    codeSnippet: `{{ config(
    materialized='table',
    partition_by={"field": "event_date", "data_type": "date", "granularity": "day"},
    cluster_by=['event_date', 'product_id']
) }}

SELECT
    event_date, product_id,
    total_views, total_cart_adds, total_checkouts, total_purchases,
    total_revenue,
    SAFE_DIVIDE(total_purchases, total_views) AS view_to_purchase_rate,
    SAFE_DIVIDE(total_purchases, total_cart_adds) AS cart_to_purchase_rate
FROM daily_events`,
  },
  {
    id: 'airflow',
    layer: 'Orchestration',
    path: 'batch',
    title: 'FinOps-Safe DAG Orchestration',
    shortTitle: 'Airflow 3 DAG',
    service: 'Apache Airflow 3',
    summary:
      'Executes dbt Silver models & tests first, branches into Ephemeral Dataproc PySpark RFM and dbt Gold product metrics in parallel, guarantees cluster deletion with all_done, and runs final Gold tests.',
    finopsNote: 'Run-scoped cluster naming (ephemeral-spark-{{ ds_nodash }}) prevents retry collisions and orphan VMs.',
    iamNote: 'Parameterized via environment variables; zero hardcoded paths or credentials in source control.',
    metricsBadge: 'all_done FinOps Guard',
    codeTitle: 'dags/lakehouse_orchestration.py',
    codeSnippet: `delete_cluster = DataprocDeleteClusterOperator(
    task_id="delete_ephemeral_cluster",
    cluster_name="ephemeral-spark-{{ ds_nodash }}",
    trigger_rule="all_done",  # FinOps safeguard: always delete even if Spark fails
)

# Enforced DAG Dependency Graph
run_dbt_silver >> [create_cluster, run_dbt_gold]
create_cluster >> submit_spark_job >> delete_cluster
[delete_cluster, run_dbt_gold] >> test_dbt_gold`,
  },
];

export interface RfmSegment {
  segment: string;
  customers: number;
  avgMonetary: number;
  avgFrequency: number;
  avgRecencyDays: number;
  action: string;
  color: string;
}

// Verified live BigQuery output from ecommerce_gold.gld_customer_rfm
export const RFM_SEGMENTS: RfmSegment[] = [
  {
    segment: 'Champions',
    customers: 34,
    avgMonetary: 357.31,
    avgFrequency: 1.5,
    avgRecencyDays: 54.0,
    action: 'VIP early access, referral rewards, zero discounting needed',
    color: '#10b981',
  },
  {
    segment: 'At Risk',
    customers: 24,
    avgMonetary: 337.6,
    avgFrequency: 1.17,
    avgRecencyDays: 84.0,
    action: 'High-priority win-back offers — high historical LTV at stake',
    color: '#f43f5e',
  },
  {
    segment: 'Need Attention',
    customers: 12,
    avgMonetary: 187.49,
    avgFrequency: 1.33,
    avgRecencyDays: 84.0,
    action: 'Personalized browse-abandonment reminders & social proof',
    color: '#f59e0b',
  },
  {
    segment: 'Loyal Customers',
    customers: 87,
    avgMonetary: 181.28,
    avgFrequency: 1.1,
    avgRecencyDays: 77.0,
    action: 'Upsell higher-margin bundles and loyalty tier milestones',
    color: '#0ea5e9',
  },
  {
    segment: 'Hibernating',
    customers: 58,
    avgMonetary: 115.88,
    avgFrequency: 1.0,
    avgRecencyDays: 84.0,
    action: 'Low-cost automated re-engagement or suppress paid retargeting',
    color: '#64748b',
  },
];

export interface FunnelStage {
  stage: string;
  label: string;
  events: number;
  uniqueUsers: number;
  stepRate: string;
  color: string;
}

// Exact verified live BigQuery counts from ecommerce_silver.slv_clickstream (4,554 unique events)
export const OMNICHANNEL_FUNNEL: FunnelStage[] = [
  { stage: 'home_view', label: 'Home View', events: 1845, uniqueUsers: 944, stepRate: '100% baseline', color: '#38bdf8' },
  { stage: 'product_view', label: 'Product View', events: 1360, uniqueUsers: 816, stepRate: '73.7% of home', color: '#0ea5e9' },
  { stage: 'add_to_cart', label: 'Add to Cart', events: 654, uniqueUsers: 505, stepRate: '48.1% of views', color: '#6366f1' },
  { stage: 'checkout', label: 'Checkout', events: 446, uniqueUsers: 371, stepRate: '68.2% of carts', color: '#f59e0b' },
  { stage: 'purchase', label: 'Purchase ($44.99k)', events: 249, uniqueUsers: 215, stepRate: '55.8% of checkouts', color: '#10b981' },
];

export interface DesignDecision {
  id: string;
  code: string;
  title: string;
  category: 'Architecture' | 'Streaming' | 'Data Quality' | 'FinOps & IAM';
  decision: string;
  rationale: string;
  tradeoff: string;
}

export const DESIGN_DECISIONS: DesignDecision[] = [
  {
    id: 'adr-001',
    code: 'ADR-001',
    title: 'Dual-Path Lambda over Pure Kappa',
    category: 'Architecture',
    decision: 'Pair a Cloud Dataflow Speed Layer with an Ephemeral Dataproc PySpark + dbt Batch Layer over a shared BigQuery Medallion store.',
    rationale:
      'Operational telemetry requires sub-minute 1-minute window aggregations (Dataflow), whereas global RFM quintiles (`ntile(5)`) require ranking across the entire historical buyer population — which is simpler, cheaper, and deterministically replayable in batch.',
    tradeoff:
      'Maintains two processing engines (Beam + Spark), mitigated by keeping Silver (`slv_clickstream`) as the single source of truth.',
  },
  {
    id: 'adr-002',
    code: 'ADR-002',
    title: '16-Minute Allowed Lateness & Accumulating Panes',
    category: 'Streaming',
    decision: 'Assign event-time watermarks via `TimestampedValue`, configure `allowed_lateness=960`, and emit late updates with `AfterWatermark(late=AfterCount(1))`.',
    rationale:
      'Mobile clickstreams frequently arrive 5–15 minutes late due to offline buffering. A 16-minute lateness window ensures late events update 1-minute operational metrics instead of being silently dropped.',
    tradeoff:
      'Accumulating mode emits pane revisions for late windows; operational dashboards simply read the latest `calculated_at` per `(window_start, event_type)`.',
  },
  {
    id: 'adr-003',
    code: 'ADR-003',
    title: 'Two-Stage Quality Gate: Beam DLQ + dbt Incremental QUALIFY',
    category: 'Data Quality',
    decision: 'Isolate malformed payloads via Beam `TaggedOutput("dead_letter")` and collapse duplicates in Silver via incremental pushdown + `QUALIFY ROW_NUMBER()` + dbt `MERGE`.',
    rationale:
      'Pub/Sub guarantees at-least-once delivery and upstream producers can emit corrupt JSON or negative prices. Quarantine prevents worker crash loops (13 bad rows isolated), while Silver pushdown avoids full Bronze scans (4,571 → 4,554 unique rows in 797 KiB).',
    tradeoff:
      'Bronze preserves raw duplicates for auditability while Silver enforces strict primary-key uniqueness verified by 15 automated dbt tests.',
  },
  {
    id: 'adr-004',
    code: 'ADR-004',
    title: 'Ephemeral Dataproc Clusters with `all_done` FinOps Safeguard',
    category: 'FinOps & IAM',
    decision: 'Provision run-scoped Dataproc clusters (`ephemeral-spark-{{ ds_nodash }}`) only after Silver dbt passes, and attach `trigger_rule="all_done"` to cluster deletion.',
    rationale:
      'Eliminates 24/7 idle Spark cluster billing (>95% compute savings) and guarantees no orphaned VMs survive even if a PySpark job fails. BI roles are restricted strictly to `ecommerce_gold`.',
    tradeoff:
      'Adds ~3 minutes of cluster spin-up latency per daily batch run, easily absorbed within a 2:00 AM daily batch SLA.',
  },
];

export interface ProofScreenshot {
  id: string;
  title: string;
  subtitle: string;
  path: string;
  verifiedNote: string;
  category: string;
}

export const PROOF_SCREENSHOTS: ProofScreenshot[] = [
  {
    id: 'e2e-summary',
    title: 'Live GCP Medallion Row Counts & DLQ Quarantine Breakdown',
    subtitle: 'BigQuery ecommerce_bronze, ecommerce_silver & ecommerce_gold verified after full E2E run',
    path: 'screenshots/bq-medallion-counts.png',
    verifiedNote: '4,571 Bronze → 4,554 Silver (17 dupes removed) • 13 malformed rows quarantined across 4 rules • 0 active VMs.',
    category: 'BigQuery',
  },
  {
    id: 'dataflow-job',
    title: 'Cloud Dataflow Streaming Job & Pub/Sub Chaos Batch',
    subtitle: 'Live DataflowRunner job 2026-12-22_04_57_49-4708918263565954396 with Storage Write API & DLQ',
    path: 'screenshots/dataflow-streaming-proof.png',
    verifiedNote: 'Ingested 250 chaos events (220 valid [19 late], 17 dup, 13 malformed) with zero worker crashes and clean cancel.',
    category: 'Dataflow',
  },
  {
    id: 'dbt-tests',
    title: 'dbt Core Silver & Gold Build + 22/22 Automated Quality Tests',
    subtitle: 'Incremental QUALIFY MERGE (797 KiB scanned) + 15/15 dbt tests + 7/7 pytest Beam CI tests',
    path: 'screenshots/dbt-tests-proof.png',
    verifiedNote: 'PASS=15 WARN=0 ERROR=0 in 10.06s + 7/7 pytest unit tests passed.',
    category: 'dbt Core & CI',
  },
  {
    id: 'gold-rfm',
    title: 'Ephemeral Dataproc PySpark RFM Segmentation & Teardown',
    subtitle: 'BigQuery ecommerce_gold.gld_customer_rfm (215 buyers across 5 active segments) + cluster auto-delete',
    path: 'screenshots/dataproc-rfm-proof.png',
    verifiedNote: 'ephemeral-spark-e2e-v2 scored 215 buyers with 1–5 quintiles and auto-deleted cleanly.',
    category: 'Dataproc PySpark',
  },
];
