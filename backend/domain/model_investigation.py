"""Contracts for local model investigations."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from backend.domain.models import CampaignNote, InvestigationRequest, MetricChange, PeriodSummary


class ModelInvestigationRequest(InvestigationRequest):
    question: str | None = Field(default=None, max_length=500)


class Hypothesis(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    hypothesis: str = Field(min_length=1)
    evidence_ids: list[str] = Field(min_length=1)


class Interpretation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    plausible_contributors: list[Hypothesis]
    suggested_checks: list[str]


class ModelInvestigationResponse(Interpretation):
    campaign_id: str
    status: Literal["complete", "no_evidence", "insufficient_evidence", "model_unavailable", "invalid_model_response", "insufficient_data"]
    baseline: PeriodSummary
    comparison: PeriodSummary
    observed_changes: dict[str, MetricChange]
    evidence: dict[str, CampaignNote]
