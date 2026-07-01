import math



from fastapi import APIRouter, Depends, HTTPException, Query, status

from sqlalchemy.orm import Session



from app.core.deps import get_optional_user
from app.database import get_db
from app.models import User

from app.api.serializers import lead_to_response, listing_to_compare_item, listing_to_response

from app.schemas import (
    CarBrandResponse,
    CarModelResponse,
    LeadCreatePublic,
    LeadResponse,
    ListingResponse,
    ListingSearchResult,
    ListingTrackRequest,
    ListingTrackResponse,
    CompareListResult,
)

from app.models.enums import (

    BodyType,

    CarCondition,

    CarOrigin,

    FuelType,

    ListingSort,

    SellerType,

    Transmission,

    TriStateStatus,

)

from app.services.listing_service import listing_service

from app.services.search_helpers import filters_applied_dict



router = APIRouter(prefix="/cars", tags=["cars"])





@router.get("", response_model=ListingSearchResult)

def search_cars(

    q: str | None = None,

    brand_id: int | None = None,

    model_id: int | None = None,

    year_min: int | None = None,

    year_max: int | None = None,

    price_min: int | None = None,

    price_max: int | None = None,

    province: str | None = None,

    district: str | None = None,

    condition: CarCondition | None = None,

    transmission: Transmission | None = None,

    fuel_type: FuelType | None = None,

    origin: CarOrigin | None = None,

    body_type: BodyType | None = None,

    seats_min: int | None = Query(None, ge=2),

    mileage_min: int | None = Query(None, ge=0),

    mileage_max: int | None = Query(None, ge=0),

    accident_history_status: TriStateStatus | None = None,

    flooded_status: TriStateStatus | None = None,

    seller_type: SellerType | None = None,

    featured_only: bool = False,

    verified_only: bool = False,

    sort: ListingSort = ListingSort.promotion,

    page: int = Query(1, ge=1),

    limit: int = Query(20, ge=1, le=50),

    db: Session = Depends(get_db),

):

    from app.schemas import ListingSearchParams



    params = ListingSearchParams(

        q=q,

        brand_id=brand_id,

        model_id=model_id,

        year_min=year_min,

        year_max=year_max,

        price_min=price_min,

        price_max=price_max,

        province=province,

        district=district,

        condition=condition,

        transmission=transmission,

        fuel_type=fuel_type,

        origin=origin,

        body_type=body_type,

        seats_min=seats_min,

        mileage_min=mileage_min,

        mileage_max=mileage_max,

        accident_history_status=accident_history_status,

        flooded_status=flooded_status,

        seller_type=seller_type,

        featured_only=featured_only,

        verified_only=verified_only,

        sort=sort,

        page=page,

        limit=limit,

    )

    listings, total, facets = listing_service.search_published(db, params)

    total_pages = math.ceil(total / limit) if total > 0 else 0

    return ListingSearchResult(

        items=[listing_to_response(l) for l in listings],

        total=total,

        page=page,

        limit=limit,

        page_size=limit,

        total_pages=total_pages,

        filters_applied=filters_applied_dict(params),

        facets=facets,

    )





@router.get("/filters")

def get_filters(db: Session = Depends(get_db)):

    return listing_service.get_filter_options(db)





@router.get("/brands", response_model=list[CarBrandResponse])

def get_brands(db: Session = Depends(get_db)):

    from app.models import CarBrand



    brands = db.query(CarBrand).filter(CarBrand.is_active.is_(True)).order_by(CarBrand.name).all()

    return [CarBrandResponse.model_validate(b) for b in brands]





@router.get("/brands/{brand_id}/models", response_model=list[CarModelResponse])

def get_models(brand_id: int, db: Session = Depends(get_db)):

    from app.models import CarModel



    models = (

        db.query(CarModel)

        .filter(CarModel.brand_id == brand_id, CarModel.is_active.is_(True))

        .order_by(CarModel.name)

        .all()

    )

    return [CarModelResponse.model_validate(m) for m in models]





@router.get("/featured", response_model=list[ListingResponse])

def featured_cars(db: Session = Depends(get_db), limit: int = Query(10, ge=1, le=20)):

    from datetime import datetime, timezone



    from sqlalchemy import desc



    from app.models import CarListing

    from app.models.enums import ListingStatus

    from app.services.promotion_service import promotion_service



    promotion_service.expire_stale_promotions(db)

    now = datetime.now(timezone.utc)

    listings = (

        db.query(CarListing)

        .options(*listing_service._listing_load_options())

        .filter(

            CarListing.status == ListingStatus.published,

            CarListing.featured_until > now,

        )

        .order_by(desc(CarListing.featured_until))

        .limit(limit)

        .all()

    )

    return [listing_to_response(l) for l in listings]





@router.get("/compare", response_model=CompareListResult)
def compare_cars(
    ids: str = Query(..., description="Danh sách id xe, phân tách bởi dấu phẩy"),
    db: Session = Depends(get_db),
):
    id_list: list[int] = []
    for part in ids.split(","):
        part = part.strip()
        if part.isdigit():
            id_list.append(int(part))
    if not id_list:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cần ít nhất một id xe hợp lệ")
    listings = listing_service.get_compare_listings(db, id_list)
    return CompareListResult(items=[listing_to_compare_item(l) for l in listings])





@router.post("/{listing_id}/leads", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
def submit_listing_lead(
    listing_id: int,
    body: LeadCreatePublic,
    db: Session = Depends(get_db),
    buyer: User | None = Depends(get_optional_user),
):
    from app.models import CarListing
    from app.models.enums import LeadSource, ListingStatus

    from app.services.lead_service import lead_service

    listing = (
        db.query(CarListing)
        .filter(CarListing.id == listing_id, CarListing.status == ListingStatus.published)
        .first()
    )
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy xe")

    lead = lead_service.create_lead(
        db,
        listing,
        LeadSource.contact_form,
        buyer=buyer,
        buyer_name=body.buyer_name,
        buyer_phone=body.buyer_phone,
        buyer_email=str(body.buyer_email) if body.buyer_email else None,
        message=body.message,
    )
    return lead_to_response(lead)


@router.post("/{listing_id}/track", response_model=ListingTrackResponse)
def track_car_event(
    listing_id: int,
    body: ListingTrackRequest,
    db: Session = Depends(get_db),
    buyer: User | None = Depends(get_optional_user),
):
    listing = listing_service.track_event(
        db,
        listing_id,
        body.event_type.value,
        buyer=buyer,
        buyer_name=body.buyer_name,
        buyer_phone=body.buyer_phone,
        buyer_email=str(body.buyer_email) if body.buyer_email else None,
        message=body.message,
    )
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy xe")
    return ListingTrackResponse(listing_id=listing.id, event_type=body.event_type)





@router.get("/{slug}/similar", response_model=list[ListingResponse])
def similar_cars(slug: str, db: Session = Depends(get_db), limit: int = Query(6, ge=1, le=12)):
    listing = listing_service.get_by_slug(db, slug)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy xe")
    similar = listing_service.get_similar_listings(db, listing, limit=limit)
    return [listing_to_response(l) for l in similar]





@router.get("/{slug}", response_model=ListingResponse)

def get_car_detail(slug: str, db: Session = Depends(get_db)):

    listing = listing_service.get_by_slug(db, slug)

    if not listing:

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy xe")

    return listing_to_response(listing)

