export const REPO_URL = 'https://github.com/Chresko08/retail-lambda-lakehouse';

export interface PipelineMetrics {
  bronzeEvents: number;
  dlqQuarantined: number;
  realtimeWindows: number;
  silverDeduplicated: number;
  duplicatesRemoved: number;
  goldProductRows: number;
  goldRfmCustomers: number;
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
  dbtTestsPassed: 15,
  pytestTestsPassed: 7,
};

export type PathFilter = 'all' | 'speed' | 'batch';

export interface ArchNode {
  id: string;
  layer: 'Ingestion' | 'Speed Layer' | 'Bronze' | 'Silver' | 'Batch Layer' | 'Gold' | 'Orchestration';
  path: 'speed' | 'batch' | 'shared';
  title: string;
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
    service: 'Google Cloud Pub/Sub',
    summary:
      'Decouples high-velocity clickstream producers from downstream processors with durable at-least-once delivery and pull subscriptions.',
    finopsNote: 'Pay-per-GiB ingested; zero idle broker servers to maintain.',
    iamNote: 'Producer SA limited to roles/pubsub.publisher; Dataflow SA scoped to roles/pubsub.subscriber.',
    metricsBadge: '250 Chaos Batch Events',
    codeTitle: 'streaming/stream_generator.py',
    codeSnippet: `publisher = pubsub_v1.PublisherClient()
topic_path = publisher.topic_path(args.project_id, args.topic)
# Live E2E Chaos Batch: 220 valid (19 late), 17 duplicates, 13 malformed
futures.append(publisher.publish(topic_path, data_str.encode("utf-8")))`,
  },
  {
    id: 'dataflow',
    layer: 'Speed Layer',
    path: 'speed',
    title: 'Watermark, DLQ & 1-Min Windows',
    service: 'Cloud Dataflow (Apache Beam)',
    summary:
      'Validates schema & price bounds, routes malformed payloads to BigQuery DLQ, writes raw Bronze via Storage Write API, and computes 1-minute fixed windows with 16-minute allowed lateness.',
    finopsNote: 'Autoscaling workers capped via --max_num_workers; Storage Write API cuts streaming insert cost by ~50%.',
    iamNote: 'Dedicated Dataflow worker SA with write-only access to ecommerce_bronze.',
    metricsBadge: '16m Allowed Lateness',
    codeTitle: 'streaming/clickstream_dataflow.py',
    codeSnippet: `parsed_stream.valid
| "Apply Fixed 1-Min Windows" >> beam.WindowInto(
    window.FixedWindows(60),
    trigger=AfterWatermark(late=AfterCount(1)),
    allowed_lateness=960,
    accumulation_mode=AccumulationMode.ACCUMULATING,
)`,
  },
  {
    id: 'bronze',
    layer: 'Bronze',
    path: 'shared',
    title: 'Immutable Raw + Dead Letter Queue',
    service: 'BigQuery (ecommerce_bronze)',
    summary:
      'Stores 4,571 raw clickstream events (daily partitioned by event_timestamp, clustered by event_type & user_id), 13 quarantined malformed records in deadletter_clickstream, and 682 1-minute telemetry windows.',
    finopsNote: 'Time partitioning + clustering prunes scanned bytes on every downstream incremental read.',
    iamNote: 'Shielded from BI/analysts; only Dataflow and dbt service accounts hold read/write grants.',
    metricsBadge: '4,571 Raw • 13 DLQ',
    codeTitle: 'BigQuery Partition & Cluster Spec',
    codeSnippet: `bronze_bq_params = {
  "timePartitioning": {"type": "DAY", "field": "event_timestamp"},
  "clustering": {"fields": ["event_type", "user_id"]},
}`,
  },
  {
    id: 'silver',
    layer: 'Silver',
    path: 'batch',
    title: 'Incremental Deduplicated Clickstream',
    service: 'dbt Core + BigQuery (ecommerce_silver)',
    summary:
      'Enforces exactly-once semantics over Pub/Sub at-least-once delivery by pushing the incremental watermark filter into Bronze before applying QUALIFY ROW_NUMBER() and dbt unique_key MERGE (4,571 → 4,554 unique rows).',
    finopsNote: 'Incremental pushdown avoids full-table scans on Bronze history (797 KiB scanned on live MERGE).',
    iamNote: 'Strict schema & singular SQL contracts (not_null, unique, accepted_values, non-negative price).',
    metricsBadge: '17 Dupes Removed • 15/15 Tests',
    codeTitle: 'models/silver/slv_clickstream.sql',
    codeSnippet: `{% if is_incremental() %}
  AND ingested_at > (
    SELECT COALESCE(MAX(ingested_at), TIMESTAMP('1970-01-01 00:00:00 UTC'))
    FROM {{ this }}
  )
{% endif %}
QUALIFY ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY ingested_at DESC) = 1`,
  },
  {
    id: 'dataproc',
    layer: 'Batch Layer',
    path: 'batch',
    title: 'Ephemeral PySpark RFM Engine',
    service: 'Cloud Dataproc + PySpark',
    summary:
      'Reads cleansed Silver data in parallel via BigQuery Storage Read API, computes Recency, Frequency, Monetary quintiles (1–5 ntile), and classifies 215 buyers into actionable lifecycle segments.',
    finopsNote: 'Ephemeral cluster spun up per DAG run and torn down unconditionally via trigger_rule="all_done".',
    iamNote: 'Dataproc SA granted Storage Read on Silver and schema-safe overwrite on Gold RFM mart.',
    metricsBadge: '215 Buyers • 5 Active Segments',
    codeTitle: 'batch/pyspark_rfm_engine.py',
    codeSnippet: `scored_rfm = (
  base_rfm
  .withColumn("recency_score", ntile(5).over(Window.orderBy(col("recency_days").desc())))
  .withColumn("frequency_score", ntile(5).over(Window.orderBy(col("frequency_count").asc())))
  .withColumn("monetary_score", ntile(5).over(Window.orderBy(col("monetary_value").asc())))
)`,
  },
  {
    id: 'gold',
    layer: 'Gold',
    path: 'batch',
    title: 'Executive RFM & Product Funnel Marts',
    service: 'BigQuery (ecommerce_gold)',
    summary:
      'Delivers BI-ready datamarts: gld_customer_rfm (215 scored buyers with LTV & churn risk) and gld_daily_product_metrics (2,389 SKU-day funnel rows with SAFE_DIVIDE conversion rates).',
    finopsNote: 'Partitioned by event_date and clustered by product_id for sub-second dashboard queries.',
    iamNote: 'BI & analyst roles receive read-only IAM strictly scoped to ecommerce_gold.',
    metricsBadge: '2,389 SKU-Days • 215 RFM',
    codeTitle: 'models/gold/gld_daily_product_metrics.sql',
    codeSnippet: `SAFE_DIVIDE(total_purchases, total_views) AS view_to_purchase_rate,
SAFE_DIVIDE(total_purchases, total_cart_adds) AS cart_to_purchase_rate`,
  },
  {
    id: 'airflow',
    layer: 'Orchestration',
    path: 'batch',
    title: 'FinOps-Safe DAG Orchestration',
    service: 'Apache Airflow 3',
    summary:
      'Executes dbt Silver models & tests first, branches into Ephemeral Dataproc PySpark RFM and dbt Gold product metrics in parallel, guarantees cluster deletion with all_done, and runs final Gold tests.',
    finopsNote: 'Run-scoped cluster naming (ephemeral-spark-{{ ds_nodash }}) prevents retry collisions and orphan VMs.',
    iamNote: 'Parameterized via environment variables; zero hardcoded paths or credentials in source control.',
    metricsBadge: 'all_done FinOps Guard',
    codeTitle: 'dags/lakehouse_orchestration.py',
    codeSnippet: `run_dbt_silver >> [create_cluster, run_dbt_gold]
create_cluster >> submit_spark_job >> delete_cluster  # trigger_rule="all_done"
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
    color: '#34d399',
  },
  {
    segment: 'At Risk',
    customers: 24,
    avgMonetary: 337.6,
    avgFrequency: 1.17,
    avgRecencyDays: 84.0,
    action: 'High-priority win-back offers — high historical LTV at stake',
    color: '#fb7185',
  },
  {
    segment: 'Need Attention',
    customers: 12,
    avgMonetary: 187.49,
    avgFrequency: 1.33,
    avgRecencyDays: 84.0,
    action: 'Personalized browse-abandonment reminders & social proof',
    color: '#fbbf24',
  },
  {
    segment: 'Loyal Customers',
    customers: 87,
    avgMonetary: 181.28,
    avgFrequency: 1.1,
    avgRecencyDays: 77.0,
    action: 'Upsell higher-margin bundles and loyalty tier milestones',
    color: '#2997ff',
  },
  {
    segment: 'Hibernating',
    customers: 58,
    avgMonetary: 115.88,
    avgFrequency: 1.0,
    avgRecencyDays: 84.0,
    action: 'Low-cost automated re-engagement or suppress paid retargeting',
    color: '#94a3b8',
  },
];

export interface ProductFunnelRow {
  productId: string;
  views: number;
  cartAdds: number;
  checkouts: number;
  purchases: number;
  revenue: number;
}

// Verified live BigQuery output from ecommerce_gold.gld_daily_product_metrics
export const TOP_PRODUCTS: ProductFunnelRow[] = [
  { productId: 'PROD-1010', views: 5, cartAdds: 1, checkouts: 1, purchases: 3, revenue: 746.08 },
  { productId: 'PROD-6316', views: 0, cartAdds: 0, checkouts: 0, purchases: 2, revenue: 674.95 },
  { productId: 'PROD-1003', views: 1, cartAdds: 0, checkouts: 0, purchases: 2, revenue: 505.07 },
  { productId: 'PROD-1040', views: 0, cartAdds: 0, checkouts: 0, purchases: 2, revenue: 493.94 },
  { productId: 'PROD-4002', views: 0, cartAdds: 0, checkouts: 0, purchases: 2, revenue: 466.98 },
];

export interface InterviewAdr {
  id: string;
  question: string;
  category: 'Architecture' | 'Streaming' | 'Data Quality' | 'FinOps & IAM';
  tldr: string;
  deepAnswer: string;
  tradeoff: string;
}

export const INTERVIEW_ADRS: InterviewAdr[] = [
  {
    id: 'lambda-vs-kappa',
    question: 'Why did you choose a Lambda Architecture instead of pure Kappa?',
    category: 'Architecture',
    tldr: 'Sub-minute operational telemetry needs streaming (Dataflow), while global RFM quintiles (`ntile(5)`) require a full-history batch window (PySpark).',
    deepAnswer:
      'The Speed Layer (Pub/Sub + Dataflow) powers low-latency 1-minute event counts and raw Bronze landing via BigQuery Storage Write API. Meanwhile, RFM customer segmentation requires global window ranking (`ntile(5)`) over all historical purchases and exact deduplication across late arrivals — which is far simpler, cheaper, and deterministically replayable in the Batch Layer (dbt Silver + Ephemeral Dataproc PySpark).',
    tradeoff:
      'Lambda introduces two codebases (Beam + Spark), which I mitigated by unifying both paths around a single BigQuery Medallion storage layer so Silver is the shared source of truth.',
  },
  {
    id: 'watermark-lateness',
    question: 'How do you handle late-arriving mobile events without crashing or losing metrics?',
    category: 'Streaming',
    tldr: 'Event-time watermarking + 16-minute allowed lateness + `AfterWatermark(late=AfterCount(1))` accumulating panes.',
    deepAnswer:
      'Each valid event is stamped with its true `event_timestamp` via `beam.window.TimestampedValue`. Because mobile clients can arrive 5–15 minutes late, the 1-minute `FixedWindows(60)` stage configures `allowed_lateness=960` (16 minutes) and `AccumulationMode.ACCUMULATING` with `AfterWatermark(late=AfterCount(1))`, so late arrivals emit updated counts rather than being silently dropped.',
    tradeoff:
      'Accumulating mode emits multiple pane revisions for the same window; downstream operational queries simply take the latest `calculated_at` per `(window_start, event_type)`.',
  },
  {
    id: 'dlq-dedup',
    question: 'How do you guarantee exactly-once analytics over at-least-once Pub/Sub delivery and bad JSON?',
    category: 'Data Quality',
    tldr: 'Two-stage defense: Beam side-output DLQ isolates bad payloads; dbt incremental pushdown + `QUALIFY` + `MERGE` eliminates duplicates.',
    deepAnswer:
      'First, `ValidateAndParseEvents` catches malformed JSON, missing mandatory fields, invalid `event_type`, and negative prices, routing them to a TaggedOutput (`dead_letter`) that writes to `deadletter_clickstream` without crashing workers (proven live: 13 malformed rows quarantined). Second, `slv_clickstream.sql` pushes the `ingested_at > MAX(ingested_at)` watermark filter inside the CTE, applies `QUALIFY ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY ingested_at DESC) = 1`, and merges on `unique_key="event_id"` (proven live: 4,571 Bronze → 4,554 unique Silver).',
    tradeoff:
      'Bronze preserves raw at-least-once records for auditability, while Silver guarantees 100% uniqueness verified by dbt `unique` + `not_null` tests.',
  },
  {
    id: 'finops-dataproc',
    question: 'How does this pipeline enforce cloud FinOps and IAM governance?',
    category: 'FinOps & IAM',
    tldr: 'Ephemeral Dataproc clusters with Airflow `trigger_rule="all_done"`, partitioned/clustered BigQuery tables, and Gold-only BI IAM.',
    deepAnswer:
      'Instead of keeping a 24/7 Spark cluster burning compute, Airflow creates a run-scoped cluster (`ephemeral-spark-{{ ds_nodash }}`) only after Silver dbt succeeds, submits `pyspark_rfm_engine.py`, and attaches `trigger_rule="all_done"` to `DataprocDeleteClusterOperator` so clusters are destroyed even if Spark throws an exception. On BigQuery, Bronze, Silver, and Gold are partitioned and clustered to minimize scanned bytes, and BI tools only receive IAM access to `ecommerce_gold`.',
    tradeoff:
      'Ephemeral clusters add ~3 minutes of spin-up overhead per daily batch run, which is negligible for a 2:00 AM daily SLA and saves >95% of compute cost.',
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
