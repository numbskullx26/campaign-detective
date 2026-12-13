from fastapi import APIRouter, HTTPException
from backend.api.dependencies import require_campaign
from backend.core.config import MODEL_NAME
from backend.domain.models import EvidenceSearchRequest, EvidenceSearchResponse
from backend.retrieval.store import search_evidence

router = APIRouter(tags=["evidence"])


@router.post("/evidence/search", response_model=EvidenceSearchResponse)
def evidence_search(request: EvidenceSearchRequest) -> EvidenceSearchResponse:
    require_campaign(request.campaign_id)
    try:
        hits = search_evidence(request.campaign_id, request.period.start_date,
                               request.period.end_date, request.query, request.top_k)
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    return EvidenceSearchResponse(campaign_id=request.campaign_id, period=request.period,
                                  query=request.query, embedding_model=MODEL_NAME, results=hits)
