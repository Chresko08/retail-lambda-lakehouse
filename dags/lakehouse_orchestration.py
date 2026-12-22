import os
from datetime import datetime, timedelta
from pathlib import Path

from airflow import DAG
from airflow.providers.google.cloud.operators.dataproc import (
    DataprocCreateClusterOperator,
    DataprocDeleteClusterOperator,
    DataprocSubmitJobOperator,
)

try:
    from airflow.providers.standard.operators.bash import BashOperator
except ImportError:
    from airflow.operators.bash import BashOperator

PROJECT_ID = os.getenv("GCP_PROJECT_ID", "retail-lambda-lakehouse")
REGION = os.getenv("GCP_REGION", "us-central1")
STAGING_BUCKET = os.getenv("DATAPROC_STAGING_BUCKET", f"gs://{PROJECT_ID}-dataproc-staging")
REPO_ROOT = Path(os.getenv("LAKEHOUSE_REPO_ROOT", Path(__file__).resolve().parents[1]))
DBT_PROJECT_DIR = REPO_ROOT / "retail_lakehouse_dbt"
DBT_BIN = os.getenv("DBT_BIN", "dbt")

# Run-scoped ephemeral cluster name prevents collisions across retries/backfills
CLUSTER_NAME = "ephemeral-spark-{{ ds_nodash }}"

CLUSTER_CONFIG = {
    "master_config": {
        "num_instances": 1,
        "machine_type_uri": "n1-standard-2",
        "disk_config": {"boot_disk_type": "pd-standard", "boot_disk_size_gb": 50},
    },
    "software_config": {
        "image_version": "2.2-debian12",
    },
    "config_bucket": STAGING_BUCKET.replace("gs://", ""),
}

PYSPARK_JOB = {
    "reference": {"project_id": PROJECT_ID},
    "placement": {"cluster_name": CLUSTER_NAME},
    "pyspark_job": {
        "main_python_file_uri": f"{STAGING_BUCKET}/scripts/pyspark_rfm_engine.py",
        "args": [f"--project_id={PROJECT_ID}"],
    },
}

default_args = {
    "owner": "data_engineering_team",
    "depends_on_past": False,
    "email_on_failure": False,
    "email_on_retry": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=5),
}

with DAG(
    dag_id="retail_lakehouse_batch_pipeline",
    default_args=default_args,
    schedule="0 2 * * *",  # Runs daily at 2:00 AM UTC
    start_date=datetime(2026, 9, 28),
    catchup=False,
    tags=["lakehouse", "batch", "spark", "dbt", "finops"],
) as dag:
    # Step 1: Materialize and test Silver layer FIRST so downstream PySpark & Gold read fresh, deduplicated data
    run_dbt_silver = BashOperator(
        task_id="run_dbt_silver",
        bash_command=f"cd '{DBT_PROJECT_DIR}' && {DBT_BIN} run --select silver && {DBT_BIN} test --select silver",
    )

    # Step 2A: Provision ephemeral Dataproc cluster, execute PySpark RFM Engine, and guarantee teardown
    create_cluster = DataprocCreateClusterOperator(
        task_id="create_ephemeral_cluster",
        project_id=PROJECT_ID,
        cluster_config=CLUSTER_CONFIG,
        region=REGION,
        cluster_name=CLUSTER_NAME,
    )

    submit_spark_job = DataprocSubmitJobOperator(
        task_id="run_rfm_pyspark_job",
        job=PYSPARK_JOB,
        region=REGION,
        project_id=PROJECT_ID,
    )

    delete_cluster = DataprocDeleteClusterOperator(
        task_id="delete_ephemeral_cluster",
        project_id=PROJECT_ID,
        cluster_name=CLUSTER_NAME,
        region=REGION,
        trigger_rule="all_done",  # FinOps safeguard: always delete cluster even if Spark fails
    )

    # Step 2B: Materialize Gold product funnel metrics in parallel with PySpark RFM
    run_dbt_gold = BashOperator(
        task_id="run_dbt_gold",
        bash_command=f"cd '{DBT_PROJECT_DIR}' && {DBT_BIN} run --select gold",
    )

    # Step 3: Run final Gold data quality contract tests after both Gold pipelines complete
    test_dbt_gold = BashOperator(
        task_id="test_dbt_gold",
        bash_command=f"cd '{DBT_PROJECT_DIR}' && {DBT_BIN} test --select gold",
    )

    # DAG Dependency Graph
    run_dbt_silver >> [create_cluster, run_dbt_gold]
    create_cluster >> submit_spark_job >> delete_cluster
    [delete_cluster, run_dbt_gold] >> test_dbt_gold
