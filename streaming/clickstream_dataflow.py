import argparse
import json
import logging
from datetime import datetime, timezone
import apache_beam as beam
from apache_beam import pvalue, window
from apache_beam.transforms.trigger import AccumulationMode, AfterCount, AfterWatermark
from apache_beam.utils.timestamp import Timestamp
from apache_beam.options.pipeline_options import (
    GoogleCloudOptions,
    PipelineOptions,
    SetupOptions,
    StandardOptions,
)

MANDATORY_FIELDS = ["event_id", "session_id", "user_id", "event_timestamp", "event_type"]
VALID_EVENT_TYPES = {"home_view", "product_view", "add_to_cart", "checkout", "purchase"}

BRONZE_SCHEMA = (
    "event_id:STRING, session_id:STRING, user_id:STRING, "
    "event_timestamp:TIMESTAMP, event_type:STRING, product_id:STRING, "
    "price:FLOAT64, device_type:STRING, traffic_source:STRING, ingested_at:TIMESTAMP"
)
DLQ_SCHEMA = "raw_payload:STRING, error_message:STRING, quarantined_at:TIMESTAMP"
METRICS_SCHEMA = (
    "window_start:TIMESTAMP, window_end:TIMESTAMP, "
    "event_type:STRING, event_count:INT64, calculated_at:TIMESTAMP"
)


class ValidateAndParseEvents(beam.DoFn):
    def process(self, element):
        try:
            raw_str = element.decode("utf-8") if isinstance(element, bytes) else element
            record = json.loads(raw_str)
            if not isinstance(record, dict):
                raise ValueError("Payload must be a JSON object")

            for field in MANDATORY_FIELDS:
                if field not in record or record[field] is None or str(record[field]).strip() == "":
                    raise ValueError(f"Missing mandatory field: {field}")

            if record["event_type"] not in VALID_EVENT_TYPES:
                raise ValueError(f"Unsupported event_type: {record['event_type']}")

            price = record.get("price")
            if price is not None:
                price_float = float(price)
                if price_float < 0:
                    raise ValueError(f"Negative price not allowed: {price_float}")
                record["price"] = price_float

            event_dt = datetime.fromisoformat(record["event_timestamp"])
            if event_dt.tzinfo is None:
                event_dt = event_dt.replace(tzinfo=timezone.utc)
            epoch_seconds = event_dt.timestamp()

            # Convert to Beam native Timestamp for BigQuery Storage Write API compatibility
            record["event_timestamp"] = Timestamp(epoch_seconds)
            record["ingested_at"] = Timestamp(datetime.now(timezone.utc).timestamp())

            yield beam.window.TimestampedValue(record, epoch_seconds)

        except Exception as e:
            raw_repr = element.decode("utf-8", errors="replace") if isinstance(element, bytes) else str(element)
            yield pvalue.TaggedOutput(
                "dead_letter",
                {
                    "raw_payload": raw_repr,
                    "error_message": str(e),
                    "quarantined_at": Timestamp(datetime.now(timezone.utc).timestamp()),
                },
            )


class FormatWindowAggregation(beam.DoFn):
    def process(self, element, window=beam.DoFn.WindowParam):
        event_type, count = element
        yield {
            "window_start": window.start,
            "window_end": window.end,
            "event_type": event_type,
            "event_count": count,
            "calculated_at": Timestamp(datetime.now(timezone.utc).timestamp()),
        }


def run(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--input_subscription",
        required=True,
        help="Pub/Sub subscription: projects/<PROJECT_ID>/subscriptions/<SUB_NAME>",
    )
    parser.add_argument(
        "--dataset",
        default="ecommerce_bronze",
        help="BigQuery target dataset",
    )
    parser.add_argument(
        "--allowed_lateness_seconds",
        type=int,
        default=960,
        help="Allowed lateness for 1-minute operational windows (default: 960s / 16 min)",
    )

    known_args, pipeline_args = parser.parse_known_args(argv)

    options = PipelineOptions(pipeline_args)
    options.view_as(StandardOptions).streaming = True
    options.view_as(SetupOptions).save_main_session = True

    project_id = options.view_as(GoogleCloudOptions).project
    if not project_id:
        raise ValueError("Missing required GCP --project pipeline option.")
    dataset_id = known_args.dataset

    raw_table = f"{project_id}:{dataset_id}.bronze_clickstream"
    dlq_table = f"{project_id}:{dataset_id}.deadletter_clickstream"
    metrics_table = f"{project_id}:{dataset_id}.realtime_event_counts"

    bronze_bq_params = {
        "timePartitioning": {"type": "DAY", "field": "event_timestamp"},
        "clustering": {"fields": ["event_type", "user_id"]},
    }

    with beam.Pipeline(options=options) as p:
        # 1. Read byte stream from Pub/Sub
        raw_stream = p | "Read From PubSub" >> beam.io.ReadFromPubSub(
            subscription=known_args.input_subscription
        )

        # 2. Parse, validate, assign event-time watermark, and route malformed payloads to DLQ
        parsed_stream = raw_stream | "Parse & Validate" >> beam.ParDo(
            ValidateAndParseEvents()
        ).with_outputs("dead_letter", main="valid")

        # 3. Sink 1: Bronze Raw Streaming Sink (partitioned & clustered for cost governance)
        parsed_stream.valid | "Write Bronze Events" >> beam.io.WriteToBigQuery(
            table=raw_table,
            schema=BRONZE_SCHEMA,
            additional_bq_parameters=bronze_bq_params,
            write_disposition=beam.io.BigQueryDisposition.WRITE_APPEND,
            create_disposition=beam.io.BigQueryDisposition.CREATE_IF_NEEDED,
            method=beam.io.WriteToBigQuery.Method.STORAGE_WRITE_API,
        )

        # 4. Sink 2: Quarantine Dead-Letter Table
        parsed_stream.dead_letter | "Write Dead Letter" >> beam.io.WriteToBigQuery(
            table=dlq_table,
            schema=DLQ_SCHEMA,
            write_disposition=beam.io.BigQueryDisposition.WRITE_APPEND,
            create_disposition=beam.io.BigQueryDisposition.CREATE_IF_NEEDED,
            method=beam.io.WriteToBigQuery.Method.STORAGE_WRITE_API,
        )

        # 5. Sink 3: 1-Minute Fixed Window Operational Telemetry (handles up to 16-min late arrivals)
        (
            parsed_stream.valid
            | "Apply Fixed 1-Min Windows" >> beam.WindowInto(
                window.FixedWindows(60),
                trigger=AfterWatermark(late=AfterCount(1)),
                allowed_lateness=known_args.allowed_lateness_seconds,
                accumulation_mode=AccumulationMode.ACCUMULATING,
            )
            | "Map Event Type Keys" >> beam.Map(lambda x: (x["event_type"], 1))
            | "Sum Counts by Type" >> beam.CombinePerKey(sum)
            | "Format Metrics Row" >> beam.ParDo(FormatWindowAggregation())
            | "Write Metrics Table" >> beam.io.WriteToBigQuery(
                table=metrics_table,
                schema=METRICS_SCHEMA,
                write_disposition=beam.io.BigQueryDisposition.WRITE_APPEND,
                create_disposition=beam.io.BigQueryDisposition.CREATE_IF_NEEDED,
                method=beam.io.WriteToBigQuery.Method.STORAGE_WRITE_API,
            )
        )


if __name__ == "__main__":
    logging.getLogger().setLevel(logging.INFO)
    run()
