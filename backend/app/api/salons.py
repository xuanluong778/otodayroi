import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.serializers import listing_to_response
from app.database import get_db
from app.models import CarListing, Salon
from app.models.enums import ListingStatus
from app.schemas import ListingSearchResult, SalonListingsSearchParams, SalonPublicResponse
from app.services.salon_service import salon_service

router = APIRouter(prefix="/salons", tags=["salons"])


def _salon_public(db: Session, salon: Salon) -> SalonPublicResponse:
    listing_count = (
        db.query(func.count(CarListing.id))
        .filter(CarListing.salon_id == salon.id, CarListing.status == ListingStatus.published)
        .scalar()
        or 0
    )
    return SalonPublicResponse(
        id=salon.id,
        name=salon.name,
        slug=salon.slug,
        logo_url=salon.logo_url,
        cover_url=salon.cover_url,
        phone=salon.phone,
        zalo_phone=salon.zalo_phone,
        address=salon.address,
        province=salon.province,
        district=salon.district,
        description=salon.description,
        is_verified=salon.is_verified,
        verified_at=salon.verified_at,
        listing_count=listing_count,
    )


@router.get("/{slug}", response_model=SalonPublicResponse)
def get_salon(slug: str, db: Session = Depends(get_db)):
    salon = salon_service.get_by_slug(db, slug)
    if not salon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy salon")
    return _salon_public(db, salon)


@router.get("/{slug}/listings", response_model=ListingSearchResult)
def salon_listings(
    slug: str,
    q: str | None = None,
    brand_id: int | None = None,
    price_min: int | None = None,
    price_max: int | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    salon = salon_service.get_by_slug(db, slug)
    if not salon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy salon")

    params = SalonListingsSearchParams(
        q=q,
        brand_id=brand_id,
        price_min=price_min,
        price_max=price_max,
        page=page,
        limit=limit,
    )
    listings, total = salon_service.search_listings(db, salon, params)
    total_pages = math.ceil(total / limit) if total > 0 else 0
    return ListingSearchResult(
        items=[listing_to_response(l) for l in listings],
        total=total,
        page=page,
        limit=limit,
        page_size=limit,
        total_pages=total_pages,
    )
