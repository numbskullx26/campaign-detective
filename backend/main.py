from datetime import date

from fastapi import FastAPI, HTTPException
from .data import CAMPAIGNS
from .metrics import summarize
from .notes import select_notes
from .periods import period_rows
from .models import InvestigationRequest, InvestigationResponse
from .investigations import investigate

app = FastAPI(title="Campaign Detective API", version="0.1.0")


@app.get("/api/health")
async def health() -> dict[str, str]:
    """Report whether the API is ready to receive requests."""
    return {"status": "ok"}


@app.get("/api/campaigns")
async def campaigns() -> dict:
    return {"campaigns": CAMPAIGNS, "data_range": {"start": "2026-11-01", "end": "2026-11-30"}}


@app.get("/api/metrics")
async def metrics(campaign_id: str, start_date: date, end_date: date) -> dict:
    if campaign_id not in {campaign["id"] for campaign in CAMPAIGNS}:
        raise HTTPException(404, "Campaign not found")
    if start_date > end_date:
        raise HTTPException(422, "start_date must be on or before end_date")
    start, end = start_date.isoformat(), end_date.isoformat()
    rows = period_rows(campaign_id, start_date, end_date)
    return {
        "campaign_id": campaign_id, "start_date": start, "end_date": end,
        "days_with_data": len(rows), **summarize(rows),
        "daily": [{**row, "kpis": summarize([row])["kpis"]} for row in rows],
        "notes": [note.model_dump(mode="json") for note in select_notes(campaign_id, start_date, end_date)],
    }


@app.post("/api/investigations", response_model=InvestigationResponse)
async def investigation(request: InvestigationRequest) -> InvestigationResponse:
    if request.campaign_id not in {campaign["id"] for campaign in CAMPAIGNS}:
        raise HTTPException(404, "Campaign not found")
    return investigate(request)
