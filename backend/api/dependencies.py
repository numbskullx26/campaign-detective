"""Shared HTTP validation dependencies."""
from fastapi import HTTPException
from backend.data.campaigns import CAMPAIGNS


def require_campaign(campaign_id: str) -> str:
    if campaign_id not in {campaign["id"] for campaign in CAMPAIGNS}:
        raise HTTPException(404, "Campaign not found")
    return campaign_id
