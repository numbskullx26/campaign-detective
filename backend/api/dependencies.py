"""Shared HTTP validation dependencies."""
from fastapi import HTTPException
from backend.data.datasets import campaigns


def require_campaign(campaign_id: str) -> str:
    if campaign_id not in {campaign["id"] for campaign in campaigns()}:
        raise HTTPException(404, "Campaign not found")
    return campaign_id
