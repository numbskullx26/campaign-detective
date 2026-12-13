from datetime import date
from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import require_campaign
from backend.services.metrics import summarize
from backend.services.notes import select_notes
from backend.services.periods import period_rows

router = APIRouter(tags=["metrics"])


@router.get("/metrics")
async def metrics(start_date: date, end_date: date,
                  campaign_id: str = Depends(require_campaign)) -> dict:
    if start_date > end_date:
        raise HTTPException(422, "start_date must be on or before end_date")
    rows = period_rows(campaign_id, start_date, end_date)
    return {
        "campaign_id": campaign_id, "start_date": start_date.isoformat(), "end_date": end_date.isoformat(),
        "days_with_data": len(rows), **summarize(rows),
        "daily": [{**row, "kpis": summarize([row])["kpis"]} for row in rows],
        "notes": [note.model_dump(mode="json") for note in select_notes(campaign_id, start_date, end_date)],
    }
