"""Validated domain models shared by campaign-note data and API responses."""
from datetime import date
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class NoteCategory(str, Enum):
    LANDING_PAGE_RELEASE = "landing_page_release"
    CREATIVE_CHANGE = "creative_change"
    BUDGET_ADJUSTMENT = "budget_adjustment"
    PROMOTION = "promotion"
    TRACKING_INCIDENT = "tracking_incident"


class CampaignNote(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", str_strip_whitespace=True)

    note_id: str = Field(min_length=1, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    campaign_id: str = Field(min_length=1)
    event_date: date
    category: NoteCategory
    title: str = Field(min_length=1)
    description: str = Field(min_length=1)
    source_reference: str = Field(min_length=1)
