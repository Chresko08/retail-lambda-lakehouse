#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${GCP_PROJECT_ID:-retail-lambda-lakehouse}"
REGION="${GCP_REGION:-us-central1}"
TOPIC_ID="${PUBSUB_TOPIC_ID:-ecommerce-clickstream}"
SUBSCRIPTION_ID="${PUBSUB_SUBSCRIPTION_ID:-ecommerce-clickstream-sub}"
DATAFLOW_BUCKET="gs://${PROJECT_ID}-dataflow-temp"
DATAPROC_BUCKET="gs://${PROJECT_ID}-dataproc-staging"

echo "==> Configuring Retail Lambda Lakehouse GCP resources in project: ${PROJECT_ID} (${REGION})"

# 1. Pub/Sub Topic & Pull Subscription
if ! gcloud pubsub topics describe "${TOPIC_ID}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud pubsub topics create "${TOPIC_ID}" --project="${PROJECT_ID}"
else
  echo "  [OK] Pub/Sub topic ${TOPIC_ID} exists"
fi

if ! gcloud pubsub subscriptions describe "${SUBSCRIPTION_ID}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud pubsub subscriptions create "${SUBSCRIPTION_ID}" \
    --topic="${TOPIC_ID}" \
    --ack-deadline=60 \
    --project="${PROJECT_ID}"
else
  echo "  [OK] Pub/Sub subscription ${SUBSCRIPTION_ID} exists"
fi

# 2. BigQuery Medallion Datasets (Bronze, Silver, Gold)
for DATASET in ecommerce_bronze ecommerce_silver ecommerce_gold; do
  if ! bq show --project_id="${PROJECT_ID}" "${DATASET}" >/dev/null 2>&1; then
    bq mk --location="${REGION}" --dataset "${PROJECT_ID}:${DATASET}"
  else
    echo "  [OK] BigQuery dataset ${DATASET} exists"
  fi
done

# 3. GCS Buckets for Dataflow temp & Dataproc staging
for BUCKET in "${DATAFLOW_BUCKET}" "${DATAPROC_BUCKET}"; do
  if ! gcloud storage buckets describe "${BUCKET}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    gcloud storage buckets create "${BUCKET}" --location="${REGION}" --project="${PROJECT_ID}"
  else
    echo "  [OK] GCS bucket ${BUCKET} exists"
  fi
done

# 4. Upload PySpark RFM Engine script to Dataproc staging bucket
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
gcloud storage cp "${SCRIPT_DIR}/batch/pyspark_rfm_engine.py" "${DATAPROC_BUCKET}/scripts/pyspark_rfm_engine.py"
echo "  [OK] Uploaded batch/pyspark_rfm_engine.py -> ${DATAPROC_BUCKET}/scripts/pyspark_rfm_engine.py"

echo "==> GCP setup complete."
