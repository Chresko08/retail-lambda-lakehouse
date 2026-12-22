import argparse
import os
from pyspark.sql import DataFrame, SparkSession
from pyspark.sql.functions import (
    avg,
    col,
    concat,
    count,
    current_date,
    current_timestamp,
    datediff,
    greatest,
    lit,
    max as spark_max,
    ntile,
    round as spark_round,
    sum as spark_sum,
    when,
)
from pyspark.sql.window import Window


def compute_rfm_dataframe(silver_df: DataFrame) -> DataFrame:
    """Compute Recency, Frequency, Monetary metrics, 1-5 quintile scores, and customer segments."""
    purchases_df = silver_df.filter(
        (col("event_type") == "purchase") & col("price").isNotNull() & (col("price") >= 0)
    )

    base_rfm = purchases_df.groupBy("user_id").agg(
        greatest(
            lit(0), datediff(current_date(), spark_max(col("event_timestamp")))
        ).alias("recency_days"),
        count("event_id").alias("frequency_count"),
        spark_round(spark_sum("price"), 2).alias("monetary_value"),
        spark_round(avg("price"), 2).alias("avg_order_value"),
        spark_max(col("event_timestamp")).alias("last_purchase_at"),
    )

    # 1-5 quintile scoring (5 = best: lowest recency_days, highest frequency & monetary)
    recency_window = Window.orderBy(col("recency_days").desc())
    frequency_window = Window.orderBy(col("frequency_count").asc())
    monetary_window = Window.orderBy(col("monetary_value").asc())

    scored_rfm = (
        base_rfm.withColumn("recency_score", ntile(5).over(recency_window))
        .withColumn("frequency_score", ntile(5).over(frequency_window))
        .withColumn("monetary_score", ntile(5).over(monetary_window))
        .withColumn(
            "rfm_score",
            concat(col("recency_score"), col("frequency_score"), col("monetary_score")),
        )
        .withColumn(
            "customer_segment",
            when(
                (col("recency_score") >= 4)
                & (col("frequency_score") >= 4)
                & (col("monetary_score") >= 4),
                lit("Champions"),
            )
            .when(
                (col("recency_score") >= 3) & (col("frequency_score") >= 3),
                lit("Loyal Customers"),
            )
            .when(
                (col("recency_score") >= 4) & (col("frequency_score") <= 2),
                lit("Potential Loyalists"),
            )
            .when(
                (col("recency_score") <= 2) & (col("monetary_score") >= 4),
                lit("At Risk"),
            )
            .when(
                (col("recency_score") <= 2) & (col("frequency_score") <= 2),
                lit("Hibernating"),
            )
            .otherwise(lit("Need Attention")),
        )
        .withColumn("calculated_at", current_timestamp())
    )

    return scored_rfm


def calculate_rfm(project_id: str) -> None:
    spark = SparkSession.builder.appName("Customer-RFM-Engine").getOrCreate()
    try:
        # Read cleansed Silver data via BigQuery Storage Read API
        silver_df = (
            spark.read.format("bigquery")
            .option("table", f"{project_id}.ecommerce_silver.slv_clickstream")
            .load()
        )

        rfm_df = compute_rfm_dataframe(silver_df)

        # Write scored RFM customer segments to Gold business mart (schema-safe overwrite via staging bucket)
        staging_bucket = os.getenv("DATAPROC_STAGING_BUCKET", f"{project_id}-dataproc-staging").replace("gs://", "")
        (
            rfm_df.write.format("bigquery")
            .option("table", f"{project_id}.ecommerce_gold.gld_customer_rfm")
            .option("temporaryGcsBucket", staging_bucket)
            .mode("overwrite")
            .save()
        )
    finally:
        spark.stop()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="PySpark Customer RFM Segmentation Engine")
    parser.add_argument(
        "--project_id",
        default=os.getenv("GCP_PROJECT_ID", "retail-lambda-lakehouse"),
        help="GCP Project ID",
    )
    args = parser.parse_args()
    calculate_rfm(args.project_id)
