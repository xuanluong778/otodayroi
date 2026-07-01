from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.serializers import listing_to_response
from app.database import get_db
from app.schemas import CarAdvisorRequest, CarAdvisorResponse, CarAdvisorListingItem
from app.services.car_advisor_service import car_advisor_service

router = APIRouter(prefix="/ai", tags=["ai"])


def _client_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    if request.client:
        return request.client.host or "anon"
    return "anon"


@router.post("/car-advisor", response_model=CarAdvisorResponse)
async def car_advisor(
    data: CarAdvisorRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    result = await car_advisor_service.advise(
        db,
        message=data.message,
        budget_min=data.budget_min,
        budget_max=data.budget_max,
        province=data.province,
        seats=data.seats,
        body_type=data.body_type,
        fuel_type=data.fuel_type,
        usage_need=data.usage_need,
        client_key=_client_key(request),
    )
    items = [
        CarAdvisorListingItem(
            listing=listing_to_response(listing),
            reason=result["reasons"].get(listing.id, ""),
        )
        for listing in result["listings"]
    ]
    return CarAdvisorResponse(
        summary=result["summary"],
        disclaimer=result["disclaimer"],
        filters_understood=result["filters_understood"],
        filter_labels=result["filter_labels"],
        total_matched=result["total_matched"],
        recommendations=items,
        expand_suggestions=result["expand_suggestions"],
        used_ai=result["used_ai"],
    )
