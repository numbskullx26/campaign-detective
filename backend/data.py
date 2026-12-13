"""Deterministic, fictional USD data: 30 daily observations per campaign."""
from datetime import date

CAMPAIGNS = [
    {"id": "meadow-launch", "name": "Meadow · Autumn launch", "currency": "USD"},
    {"id": "atlas-evergreen", "name": "Atlas · Evergreen", "currency": "USD"},
]


def seed_data() -> list[dict]:
    rows = []
    for day in range(1, 31):
        weight = (day - 1) % 3 + 1
        purchases = (20 if day < 16 else 10) * weight
        rows.append({
            "date": date(2026, 11, day).isoformat(), "campaign_id": "meadow-launch",
            "impressions": 10000 * weight, "clicks": 200 * weight,
            "spend": 100 * weight, "purchases": purchases,
            "attributed_revenue": purchases * 50,
        })
        rows.append({
            "date": date(2026, 11, day).isoformat(), "campaign_id": "atlas-evergreen",
            "impressions": 8000, "clicks": 160, "spend": 80,
            "purchases": 8, "attributed_revenue": 640,
        })
    return rows


DAILY_DATA = seed_data()
RELEASE = {"date": "2026-11-16", "title": "Landing-page release", "note_id": "meadow-release-2026-11-16", "text": "Fictional campaign log: Meadow landing-page v2 launched on November 16. The purchase funnel changed; ad delivery and creative were unchanged. This timing is a plausible contributor, not proof of causation."}
