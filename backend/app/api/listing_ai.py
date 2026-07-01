from fastapi import APIRouter, Depends

from app.core.deps import get_current_user
from app.models import User
from app.schemas import (
    AiGenerateDescriptionResponse,
    AiListingContext,
    AiQualityScoreResponse,
)
from app.services.listing_ai_service import listing_ai_service

router = APIRouter(prefix="/listings/ai", tags=["listing-ai"])


@router.post("/generate-description", response_model=AiGenerateDescriptionResponse)
async def generate_description(
    data: AiListingContext,
    user: User = Depends(get_current_user),
):
    result = await listing_ai_service.generate_description(
        user.id, data.model_dump(exclude_none=True)
    )
    return AiGenerateDescriptionResponse(**result)


@router.post("/quality-score", response_model=AiQualityScoreResponse)
def quality_score(
    data: AiListingContext,
    user: User = Depends(get_current_user),
):
    phone = data.contact_phone or user.phone
    payload = data.model_dump(exclude_none=True)
    payload["contact_phone"] = phone
    result = listing_ai_service.compute_quality_score(user.id, payload)
    return AiQualityScoreResponse(**result)
