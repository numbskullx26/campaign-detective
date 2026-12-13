from fastapi import APIRouter
from backend.api.dependencies import require_campaign
from backend.domain.models import InvestigationRequest, InvestigationResponse
from backend.services.investigations import investigate

router = APIRouter(tags=["investigations"])


@router.post("/investigations", response_model=InvestigationResponse)
def investigation(request: InvestigationRequest) -> InvestigationResponse:
    require_campaign(request.campaign_id)
    return investigate(request)
