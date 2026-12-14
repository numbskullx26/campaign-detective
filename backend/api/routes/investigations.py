from fastapi import APIRouter, HTTPException
from backend.retrieval.embeddings import TextTooLong
from backend.api.dependencies import require_campaign
from backend.domain.models import InvestigationRequest, InvestigationResponse
from backend.services.investigations import investigate
from backend.domain.model_investigation import ModelInvestigationRequest, ModelInvestigationResponse
from backend.services.ollama_investigation import investigate_with_ollama

router = APIRouter(tags=["investigations"])


@router.post("/investigate", response_model=ModelInvestigationResponse)
def investigate_with_model(request: ModelInvestigationRequest) -> ModelInvestigationResponse:
    require_campaign(request.campaign_id)
    try:
        return investigate_with_ollama(request)
    except TextTooLong as exc:
        raise HTTPException(422, str(exc)) from exc


@router.post("/investigations", response_model=InvestigationResponse)
def investigation(request: InvestigationRequest) -> InvestigationResponse:
    require_campaign(request.campaign_id)
    return investigate(request)
