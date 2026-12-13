from fastapi import APIRouter
from backend.data.campaigns import CAMPAIGNS

router = APIRouter(tags=["campaigns"])


@router.get("/campaigns")
async def campaigns() -> dict:
    return {"campaigns": CAMPAIGNS, "data_range": {"start": "2026-11-01", "end": "2026-11-30"}}
