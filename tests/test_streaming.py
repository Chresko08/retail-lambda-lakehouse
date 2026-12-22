import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import apache_beam as beam
from apache_beam.testing.test_pipeline import TestPipeline
from apache_beam.testing.util import assert_that, equal_to

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from streaming.clickstream_dataflow import ValidateAndParseEvents
from streaming.stream_generator import generate_event, generate_malformed_payload


def test_generate_event_valid_structure():
    payload, is_late = generate_event("USR-10001", "sess-1", late_rate=0.0)
    assert is_late is False
    for key in ("event_id", "session_id", "user_id", "event_timestamp", "event_type"):
        assert payload[key] is not None
    assert payload["user_id"] == "USR-10001"
    assert payload["session_id"] == "sess-1"
    if payload["price"] is not None:
        assert payload["price"] >= 0


def test_generate_event_late_flag():
    now = datetime.now(timezone.utc)
    payload, is_late = generate_event("USR-10002", "sess-2", late_rate=1.0)
    assert is_late is True
    event_ts = datetime.fromisoformat(payload["event_timestamp"])
    delta_minutes = (now - event_ts).total_seconds() / 60.0
    assert 4.5 <= delta_minutes <= 16.0


def test_beam_validate_and_parse_routes_valid_and_dlq():
    valid_event = json.dumps(
        {
            "event_id": "evt-001",
            "session_id": "sess-001",
            "user_id": "USR-10001",
            "event_timestamp": "2026-12-22T12:00:00+00:00",
            "event_type": "purchase",
            "product_id": "PROD-1001",
            "price": 129.99,
            "device_type": "mobile",
            "traffic_source": "direct",
        }
    ).encode("utf-8")

    missing_field = json.dumps(
        {
            "session_id": "sess-002",
            "user_id": "USR-10002",
            "event_timestamp": "2026-12-22T12:00:00+00:00",
            "event_type": "product_view",
        }
    ).encode("utf-8")

    negative_price = json.dumps(
        {
            "event_id": "evt-003",
            "session_id": "sess-003",
            "user_id": "USR-10003",
            "event_timestamp": "2026-12-22T12:00:00+00:00",
            "event_type": "purchase",
            "product_id": "PROD-1002",
            "price": -10.0,
        }
    ).encode("utf-8")

    corrupt_json = b'{"event_id": "broken'

    with TestPipeline() as p:
        outputs = (
            p
            | beam.Create([valid_event, missing_field, negative_price, corrupt_json])
            | beam.ParDo(ValidateAndParseEvents()).with_outputs("dead_letter", main="valid")
        )

        valid_ids = outputs.valid | "ExtractValidIds" >> beam.Map(lambda r: r["event_id"])
        dlq_count = outputs.dead_letter | "CountDLQ" >> beam.combiners.Count.Globally()

        assert_that(valid_ids, equal_to(["evt-001"]), label="CheckValid")
        assert_that(dlq_count, equal_to([3]), label="CheckDLQ")


def test_generate_malformed_payload_is_always_rejected():
    samples = [generate_malformed_payload().encode("utf-8") for _ in range(25)]
    with TestPipeline() as p:
        outputs = (
            p
            | beam.Create(samples)
            | beam.ParDo(ValidateAndParseEvents()).with_outputs("dead_letter", main="valid")
        )
        valid_count = outputs.valid | "CountValid" >> beam.combiners.Count.Globally()
        dlq_count = outputs.dead_letter | "CountMalformedDLQ" >> beam.combiners.Count.Globally()
        assert_that(valid_count, equal_to([0]), label="ZeroValidFromMalformed")
        assert_that(dlq_count, equal_to([25]), label="AllMalformedToDLQ")
