import argparse
import json
import os
import random
import time
import uuid
from datetime import datetime, timedelta, timezone
from google.cloud import pubsub_v1

DEFAULT_PROJECT_ID = os.getenv("GCP_PROJECT_ID", "retail-lambda-lakehouse")
DEFAULT_TOPIC_ID = os.getenv("PUBSUB_TOPIC_ID", "ecommerce-clickstream")

EVENT_WEIGHTS = [
    ("home_view", 0.35),
    ("product_view", 0.30),
    ("add_to_cart", 0.15),
    ("checkout", 0.10),
    ("purchase", 0.10),
]

PRODUCT_CATALOG = [f"PROD-{pid}" for pid in range(1001, 1041)]
DEVICES = ["mobile", "desktop", "tablet"]
TRAFFIC_SOURCES = ["organic_search", "paid_social", "direct", "email"]


def generate_event(user_id: str, session_id: str, late_rate: float = 0.05) -> tuple[dict, bool]:
    """Generate a realistic omnichannel clickstream event with optional late arrival."""
    event = random.choices(
        [e[0] for e in EVENT_WEIGHTS],
        weights=[e[1] for e in EVENT_WEIGHTS],
    )[0]

    product_id = random.choice(PRODUCT_CATALOG) if event != "home_view" else None
    price = (
        round(random.uniform(15.0, 350.0), 2)
        if event in ("add_to_cart", "checkout", "purchase")
        else None
    )

    timestamp = datetime.now(timezone.utc)
    is_late = random.random() < late_rate
    if is_late:
        timestamp -= timedelta(minutes=random.randint(5, 15))

    return (
        {
            "event_id": str(uuid.uuid4()),
            "session_id": session_id,
            "user_id": user_id,
            "event_timestamp": timestamp.isoformat(),
            "event_type": event,
            "product_id": product_id,
            "price": price,
            "device_type": random.choice(DEVICES),
            "traffic_source": random.choice(TRAFFIC_SOURCES),
        },
        is_late,
    )


def generate_malformed_payload() -> str:
    """Return an intentionally corrupted payload to exercise the Dataflow Dead Letter Queue."""
    corruption_type = random.choice(
        ["invalid_json", "missing_event_id", "negative_price", "unknown_event_type"]
    )
    if corruption_type == "invalid_json":
        return '{"event_id": "corrupt-json", "user_id": "USR-99999", '
    if corruption_type == "missing_event_id":
        return json.dumps(
            {
                "session_id": str(uuid.uuid4()),
                "user_id": "USR-99999",
                "event_timestamp": datetime.now(timezone.utc).isoformat(),
                "event_type": "product_view",
            }
        )
    if corruption_type == "negative_price":
        return json.dumps(
            {
                "event_id": str(uuid.uuid4()),
                "session_id": str(uuid.uuid4()),
                "user_id": "USR-99999",
                "event_timestamp": datetime.now(timezone.utc).isoformat(),
                "event_type": "purchase",
                "product_id": "PROD-1001",
                "price": -49.99,
            }
        )
    return json.dumps(
        {
            "event_id": str(uuid.uuid4()),
            "session_id": str(uuid.uuid4()),
            "user_id": "USR-99999",
            "event_timestamp": datetime.now(timezone.utc).isoformat(),
            "event_type": "invalid_click_action",
        }
    )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Omnichannel retail clickstream generator with chaos injection."
    )
    parser.add_argument("--project-id", default=DEFAULT_PROJECT_ID, help="GCP Project ID")
    parser.add_argument("--topic", default=DEFAULT_TOPIC_ID, help="Pub/Sub Topic ID")
    parser.add_argument("--dry-run", action="store_true", help="Print events instead of publishing")
    parser.add_argument(
        "--max-events",
        type=int,
        default=0,
        help="Stop after emitting N events (0 = stream indefinitely)",
    )
    parser.add_argument(
        "--rate",
        type=float,
        default=0.35,
        help="Average delay in seconds between events (0 for max speed)",
    )
    parser.add_argument(
        "--late-rate",
        type=float,
        default=0.05,
        help="Probability of 5-15 min late-arriving event (default: 0.05)",
    )
    parser.add_argument(
        "--malformed-rate",
        type=float,
        default=0.03,
        help="Probability of malformed payload for DLQ testing (default: 0.03)",
    )
    parser.add_argument(
        "--duplicate-rate",
        type=float,
        default=0.04,
        help="Probability of replaying a recent event_id for dedup testing (default: 0.04)",
    )
    return parser.parse_args()


def main() -> dict:
    args = parse_args()

    publisher = None
    topic_path = None
    if not args.dry_run:
        publisher = pubsub_v1.PublisherClient()
        topic_path = publisher.topic_path(args.project_id, args.topic)
        print(f"Publishing live events to {topic_path}...\n")
    else:
        print("Running in DRY_RUN mode. Printing events to console...\n")

    # Reusable pool of customer IDs so repeat purchases generate meaningful RFM Frequency & Monetary scores
    customer_pool = [f"USR-{uid}" for uid in range(10001, 10081)]
    active_sessions = []
    recent_payloads = []
    futures = []

    stats = {"total": 0, "valid": 0, "late": 0, "duplicate": 0, "malformed": 0}

    try:
        while args.max_events == 0 or stats["total"] < args.max_events:
            if not active_sessions or random.random() < 0.30:
                active_sessions.append(
                    {
                        "user_id": random.choice(customer_pool),
                        "session_id": str(uuid.uuid4()),
                        "events_left": random.randint(2, 8),
                    }
                )

            roll = random.random()
            if roll < args.malformed_rate:
                data_str = generate_malformed_payload()
                stats["malformed"] += 1
            elif recent_payloads and roll < (args.malformed_rate + args.duplicate_rate):
                data_str = random.choice(recent_payloads)
                stats["duplicate"] += 1
            else:
                session = random.choice(active_sessions)
                payload, is_late = generate_event(
                    session["user_id"], session["session_id"], late_rate=args.late_rate
                )
                session["events_left"] -= 1
                if session["events_left"] <= 0:
                    active_sessions.remove(session)

                data_str = json.dumps(payload)
                recent_payloads.append(data_str)
                if len(recent_payloads) > 50:
                    recent_payloads.pop(0)

                stats["valid"] += 1
                if is_late:
                    stats["late"] += 1

            stats["total"] += 1

            if args.dry_run:
                print(data_str)
            else:
                futures.append(publisher.publish(topic_path, data_str.encode("utf-8")))

            if args.rate > 0:
                time.sleep(random.uniform(args.rate * 0.4, args.rate * 1.6))

    except KeyboardInterrupt:
        print("\nEvent generation stopped by user.")
    finally:
        if futures:
            for fut in futures:
                fut.result(timeout=30)

    print(
        f"\nSummary: total={stats['total']}, valid={stats['valid']} "
        f"(late={stats['late']}), duplicate={stats['duplicate']}, malformed={stats['malformed']}"
    )
    return stats


if __name__ == "__main__":
    main()
