from sqlalchemy import inspect as sa_inspect

from app.models import CarListing
from app.schemas import (
    AdminListingResponse,
    CompareListingItem,
    LeadResponse,
    LeadListingSummary,
    LeadStatusLogResponse,
    ListingQualityWarning,
    ListingResponse,
    SellerPublicResponse,
)
from app.services.listing_quality_service import listing_quality_service
from app.services.promotion_helpers import is_featured_active, promotion_priority


def _seller_public(listing: CarListing) -> SellerPublicResponse | None:
    if not listing.seller:
        return None
    profile = listing.seller.seller_profile
    seller_type = profile.seller_type if profile else None
    from app.models.enums import SellerType

    salon = listing.salon
    if not salon and listing.salon_id:
        salon = getattr(listing, "_salon_loaded", None)

    is_verified_salon = bool(salon and salon.is_verified)
    salon_name = salon.name if salon else (profile.company_name if profile else None)

    return SellerPublicResponse(
        seller_type=seller_type or SellerType.individual,
        full_name=listing.seller.full_name,
        phone=listing.seller.phone,
        zalo_phone=(salon.zalo_phone if salon else None) or (profile.zalo_phone if profile else None),
        company_name=salon_name,
        salon_id=salon.id if salon else listing.salon_id,
        salon_slug=salon.slug if salon else None,
        salon_name=salon_name,
        is_verified_salon=is_verified_salon,
    )


def listing_to_response(listing: CarListing) -> ListingResponse:
    """Serialize listing without passing ORM User into seller field."""
    state = sa_inspect(listing)
    values = {attr.key: getattr(listing, attr.key) for attr in state.mapper.column_attrs}
    values["brand"] = listing.brand
    values["model"] = listing.model
    values["images"] = list(listing.images or [])
    values["seller"] = _seller_public(listing)
    values["is_featured"] = is_featured_active(listing)
    values["promotion_priority"] = promotion_priority(listing)
    return ListingResponse.model_validate(values)


def admin_listing_to_response(
    listing: CarListing,
    quality_result=None,
) -> AdminListingResponse:
    from sqlalchemy.orm import object_session

    base = listing_to_response(listing)
    db = object_session(listing)

    if quality_result is None and db is not None:
        quality_result = listing_quality_service.evaluate(db, listing)

    primary_image = next((img.url for img in listing.images if img.is_primary), None)
    if not primary_image and listing.images:
        primary_image = listing.images[0].url

    seller_email = listing.seller.email if listing.seller else None

    extra = {
        "primary_image": primary_image,
        "seller_email": seller_email,
    }
    if quality_result:
        extra.update(
            {
                "quality_score": quality_result.quality_score,
                "quality_warnings": [
                    ListingQualityWarning(**w) for w in quality_result.quality_warnings
                ],
                "suspected_duplicate": quality_result.suspected_duplicate,
                "duplicate_of_id": quality_result.duplicate_of_id,
            }
        )

    return AdminListingResponse(**base.model_dump(), **extra)


def listing_to_compare_item(listing: CarListing) -> CompareListingItem:
    primary_image = next((img.url for img in listing.images if img.is_primary), None)
    if not primary_image and listing.images:
        primary_image = listing.images[0].url

    return CompareListingItem(
        id=listing.id,
        slug=listing.slug,
        title=listing.title,
        price=listing.price,
        year=listing.year,
        mileage=listing.mileage,
        transmission=listing.transmission,
        fuel_type=listing.fuel_type,
        body_type=listing.body_type,
        province=listing.province,
        primary_image=primary_image,
        seller=_seller_public(listing),
        brand_name=listing.brand.name if listing.brand else None,
        model_name=listing.model.name if listing.model else None,
    )


def _lead_listing_summary(listing: CarListing) -> LeadListingSummary:
    primary_image = next((img.url for img in listing.images if img.is_primary), None)
    if not primary_image and listing.images:
        primary_image = listing.images[0].url
    return LeadListingSummary(
        id=listing.id,
        title=listing.title,
        slug=listing.slug,
        price=listing.price,
        year=listing.year,
        province=listing.province,
        primary_image=primary_image,
        brand_name=listing.brand.name if listing.brand else None,
        model_name=listing.model.name if listing.model else None,
    )


def lead_to_response(lead) -> LeadResponse:
    listing_summary = _lead_listing_summary(lead.listing) if lead.listing else None
    logs = [
        LeadStatusLogResponse.model_validate(log)
        for log in sorted(lead.status_logs or [], key=lambda x: x.created_at)
    ]
    return LeadResponse(
        id=lead.id,
        listing_id=lead.listing_id,
        seller_id=lead.seller_id,
        buyer_id=lead.buyer_id,
        buyer_name=lead.buyer_name,
        buyer_phone=lead.buyer_phone,
        buyer_email=lead.buyer_email,
        source=lead.source,
        message=lead.message,
        status=lead.status,
        note=lead.note,
        created_at=lead.created_at,
        updated_at=lead.updated_at,
        listing=listing_summary,
        status_logs=logs,
    )
