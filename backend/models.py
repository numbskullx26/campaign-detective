"""Validated domain models shared by campaign-note data and API responses."""
from datetime import date
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, model_validator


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
    # Structured rule input: context-only events must never become hypotheses.
    live_change: bool = False


class DateRange(BaseModel):
    model_config = ConfigDict(extra="forbid")
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def ordered(self):
        if self.start_date > self.end_date:
            raise ValueError("start_date must be on or before end_date")
        return self


class InvestigationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    campaign_id: str = Field(min_length=1)
    baseline: DateRange
    comparison: DateRange


class PeriodSummary(BaseModel):
    start_date: date
    end_date: date
    requested_days: int
    days_with_data: int
    totals: dict[str, float]
    kpis: dict[str, float | None]


class MetricChange(BaseModel):
    absolute: float | None
    relative_percent: float | None
    percentage_points: float | None = None


class Citation(BaseModel):
    note_id: str
    source_reference: str


class Contributor(BaseModel):
    rule_id: str
    title: str
    explanation: str
    reasoning_steps: list[str]
    causal_limit: str
    affected_metrics: list[str]
    citations: list[Citation]


class NoteAssessment(BaseModel):
    note_id: str
    reason: str


class InvestigationResponse(BaseModel):
    rule_version: str
    campaign_id: str
    baseline: PeriodSummary
    comparison: PeriodSummary
    changes: dict[str, dict[str, MetricChange]]
    summary: str
    notes: list[CampaignNote]
    contributors: list[Contributor]
    unselected_notes: list[NoteAssessment]
    limitations: list[str]
    alternative_explanations: list[str]
