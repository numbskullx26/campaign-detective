"""Shared campaign/date retrieval for metrics and investigations."""
from datetime import date
from backend.data.campaigns import DAILY_DATA
from backend.data.datasets import upload_id, uploaded_rows
from backend.services.metrics import summarize


def period_rows(campaign_id: str, start_date: date, end_date: date) -> list[dict]:
    start, end = start_date.isoformat(), end_date.isoformat()
    if upload_id(campaign_id):
        return uploaded_rows(campaign_id, start, end)
    return [row for row in DAILY_DATA
            if row["campaign_id"] == campaign_id and start <= row["date"] <= end]


def period_summary(campaign_id: str, start_date: date, end_date: date) -> dict:
    rows = period_rows(campaign_id, start_date, end_date)
    return {"start_date": start_date, "end_date": end_date,
            "requested_days": (end_date - start_date).days + 1,
            "days_with_data": len(rows), **summarize(rows)}
