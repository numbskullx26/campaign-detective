from fastapi import APIRouter
from backend.data.datasets import campaigns as list_campaigns

router = APIRouter(tags=["campaigns"])


@router.get("/campaigns")
async def campaigns() -> dict:
    catalog = list_campaigns()
    return {"campaigns": catalog, "data_range": {"start": min(c["data_range"]["start"] for c in catalog),
                                                 "end": max(c["data_range"]["end"] for c in catalog)}}
