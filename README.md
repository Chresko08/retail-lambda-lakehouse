# Retail Lambda Lakehouse

[![Live Showcase](https://img.shields.io/badge/Live_Showcase-GitHub_Pages-0071e3?style=for-the-badge)](https://chresko08.github.io/retail-lambda-lakehouse/)
[![GCP](https://img.shields.io/badge/Google_Cloud-Dataflow_%7C_Dataproc_%7C_BigQuery-4285F4?style=for-the-badge&logo=googlecloud&logoColor=white)](https://cloud.google.com/)
[![dbt](https://img.shields.io/badge/dbt_Core-15%2F15_Tests_Passing-FF694B?style=for-the-badge&logo=dbt&logoColor=white)](https://www.getdbt.com/)

An enterprise-grade omnichannel e-commerce **Lambda + Medallion Data Lakehouse** on Google Cloud Platform (GCP), engineered to solve real-world production challenges: late-arriving mobile events, schema drift & malformed JSON quarantine, at-least-once duplicate replays, ephemeral Spark FinOps cost governance, and Gold-only IAM isolation.

> **Interactive Walkthrough & Interview Showcase:** [https://chresko08.github.io/retail-lambda-lakehouse/](https://chresko08.github.io/retail-lambda-lakehouse/)

---

## Verified Live GCP End-to-End Results

| Layer / Table | Verified Rows | Governance & Quality Proof |
| --- | ---: | --- |
| `ecommerce_bronze.bronze_clickstream` | **4,571** | Partitioned (`event_timestamp` DAY) + clustered (`event_type`, `user_id`) via BigQuery Storage Write API |
| `ecommerce_bronze.deadletter_clickstream` | **13** | 100% of malformed JSON, missing `event_id`, negative prices (`-49.99`), and unknown event types quarantined with 0 crashes |
| `ecommerce_bronze.realtime_event_counts` | **682** | 1-minute fixed windows with 16-minute `allowed_lateness` and `AfterWatermark(late=AfterCount(1))` accumulating panes |
| `ecommerce_silver.slv_clickstream` | **4,554** | Incremental pushdown + `QUALIFY ROW_NUMBER()` + dbt `unique_key` MERGE eliminated all **17** duplicate replays |
| `ecommerce_gold.gld_daily_product_metrics` | **2,389** | Partitioned by `event_date`, clustered by `(event_date, product_id)`, divide-by-zero safe conversion rates |
| `ecommerce_gold.gld_customer_rfm` | **215** | Ephemeral Dataproc PySpark `ntile(5)` RFM scores across 5 active lifecycle segments (*Champions*, *Loyal*, *At Risk*, *Need Attention*, *Hibernating*) |
| **Automated Test Suite** | **22 / 22 PASS** | **15/15** dbt schema & singular SQL tests + **7/7** `pytest` Beam/DAG CI tests |

---

## Architecture Overview

```mermaid
flowchart LR
    Sim["stream_generator.py\n(Chaos: Late, Dup, Malformed)"] --> PubSub["Cloud Pub/Sub\necommerce-clickstream"]
    PubSub --> DF["Cloud Dataflow\n(Apache Beam Streaming)"]
    DF --> Bronze["BQ: bronze_clickstream\n(Partitioned + Clustered)"]
    DF --> DLQ["BQ: deadletter_clickstream\n(Quarantined Payloads)"]
    DF --> RT["BQ: realtime_event_counts\n(1-Min Windows + 16m Lateness)"]
    Bronze --> dbtS["dbt Silver\nslv_clickstream\n(Incremental + QUALIFY Dedup)"]
    dbtS --> Spark["Ephemeral Dataproc PySpark\npyspark_rfm_engine.py\n(1-5 RFM Scores + Segments)"]
    dbtS --> dbtG["dbt Gold\ngld_daily_product_metrics"]
    Spark --> GoldRFM["BQ: gld_customer_rfm"]
    Airflow["Apache Airflow 3 DAG\n(FinOps all_done Teardown)"] -.-> dbtS
    Airflow -.-> Spark
    Airflow -.-> dbtG
```

### 1. Speed Layer — Real-Time Streaming (Pub/Sub + Cloud Dataflow)
- **Chaos-Capable Simulator** ([streaming/stream_generator.py](streaming/stream_generator.py)): Configurable CLI flags (`--max-events`, `--late-rate`, `--malformed-rate`, `--duplicate-rate`, `--dry-run`) to stress-test watermarking, DLQ routing, and Silver deduplication.
- **Apache Beam Pipeline** ([streaming/clickstream_dataflow.py](streaming/clickstream_dataflow.py)): Validates mandatory fields, allowed `event_type` values, and non-negative prices; routes bad records to `deadletter_clickstream`; sinks raw Bronze events via BigQuery Storage Write API; computes 1-minute operational windows with 16-minute `allowed_lateness`.

### 2. Batch Layer — Transformation & Distributed Compute (dbt Core + Ephemeral Dataproc PySpark)
- **dbt Core Medallion Models** ([retail_lakehouse_dbt](retail_lakehouse_dbt)): Pushes incremental watermark filters *inside* the CTE before `QUALIFY ROW_NUMBER()` deduplication, eliminating full-table scans on Bronze, backed by 15 automated schema & singular SQL tests.
- **PySpark RFM Engine** ([batch/pyspark_rfm_engine.py](batch/pyspark_rfm_engine.py)): Reads cleansed Silver clickstream via BigQuery Storage Read API, calculates `ntile(5)` Recency, Frequency, and Monetary scores, assigns business lifecycle segments, and writes schema-safe overwrites to `ecommerce_gold.gld_customer_rfm`.

### 3. FinOps-Safe Orchestration (Apache Airflow 3)
- **DAG** ([dags/lakehouse_orchestration.py](dags/lakehouse_orchestration.py)): Enforces `run_dbt_silver >> [create_cluster, run_dbt_gold]`, uses run-scoped cluster names (`ephemeral-spark-{{ ds_nodash }}`), and attaches `trigger_rule="all_done"` to `DataprocDeleteClusterOperator` so compute clusters are always destroyed even if Spark fails.

---

## Quick Start

### 1. Provision GCP Resources (Idempotent)
```bash
gcloud auth application-default login
export GCP_PROJECT_ID="retail-lambda-lakehouse"
./scripts/setup_gcp.sh
```

### 2. Run Unit Tests Locally
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt pytest
pytest -v
```

### 3. Stream Chaos Events & Run Cloud Dataflow
```bash
python3 streaming/stream_generator.py --max-events 250 --malformed-rate 0.06 --duplicate-rate 0.06 --late-rate 0.10

python3 streaming/clickstream_dataflow.py \
  --input_subscription projects/$GCP_PROJECT_ID/subscriptions/ecommerce-clickstream-sub \
  --project $GCP_PROJECT_ID \
  --runner DataflowRunner \
  --region us-central1 \
  --temp_location gs://$GCP_PROJECT_ID-dataflow-temp/temp
```

### 4. Run dbt Transformations & Quality Contracts
```bash
cd retail_lakehouse_dbt
dbt run && dbt test
```

### 5. Orchestrate Batch Layer with Airflow
```bash
export AIRFLOW_HOME=$(pwd)
airflow standalone
```
