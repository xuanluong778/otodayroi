"""Shared search filter, sort, and facet helpers for listing search."""

from datetime import datetime, timezone

from sqlalchemy import asc, case, desc, func, nulls_last
from sqlalchemy.orm import Query, Session

from app.models import CarBrand, CarListing, SellerProfile, User
from app.models.enums import ListingSort, ListingStatus, Transmission
from app.schemas import ListingSearchParams

AUTO_TRANSMISSIONS = (Transmission.automatic, Transmission.cvt, Transmission.dct)


def filters_applied_dict(params: ListingSearchParams) -> dict:
    data = params.model_dump(exclude_none=True, exclude={"page", "limit"})
    return data


def apply_listing_filters(query: Query, params: ListingSearchParams, now: datetime | None = None) -> Query:
    now = now or datetime.now(timezone.utc)
    query = query.filter(CarListing.status == ListingStatus.published)

    if params.brand_id:
        query = query.filter(CarListing.brand_id == params.brand_id)
    if params.model_id:
        query = query.filter(CarListing.model_id == params.model_id)
    if params.year_min:
        query = query.filter(CarListing.year >= params.year_min)
    if params.year_max:
        query = query.filter(CarListing.year <= params.year_max)
    if params.price_min:
        query = query.filter(CarListing.price >= params.price_min)
    if params.price_max:
        query = query.filter(CarListing.price <= params.price_max)
    if params.mileage_min is not None:
        query = query.filter(CarListing.mileage >= params.mileage_min)
    if params.mileage_max is not None:
        query = query.filter(CarListing.mileage <= params.mileage_max)
    if params.province:
        query = query.filter(CarListing.province == params.province)
    if params.district:
        query = query.filter(CarListing.district == params.district)
    if params.condition:
        query = query.filter(CarListing.condition == params.condition)
    if params.transmission:
        if params.transmission == Transmission.automatic:
            query = query.filter(CarListing.transmission.in_(AUTO_TRANSMISSIONS))
        else:
            query = query.filter(CarListing.transmission == params.transmission)
    if params.fuel_type:
        query = query.filter(CarListing.fuel_type == params.fuel_type)
    if params.origin:
        query = query.filter(CarListing.origin == params.origin)
    if params.body_type:
        query = query.filter(CarListing.body_type == params.body_type)
    if params.seats_min:
        query = query.filter(CarListing.seats >= params.seats_min)
    if params.accident_history_status:
        query = query.filter(CarListing.accident_history_status == params.accident_history_status)
    if params.flooded_status:
        query = query.filter(CarListing.flooded_status == params.flooded_status)
    if params.featured_only:
        query = query.filter(CarListing.featured_until > now)
    if params.verified_only:
        from app.models.enums import TriStateStatus

        query = query.filter(
            CarListing.accident_history_status == TriStateStatus.no,
            CarListing.flooded_status == TriStateStatus.no,
        )
    if params.seller_type:
        query = (
            query.join(CarListing.seller)
            .join(User.seller_profile)
            .filter(SellerProfile.seller_type == params.seller_type)
        )
    return query


def apply_listing_sort(query: Query, sort: ListingSort, now: datetime | None = None) -> Query:
    now = now or datetime.now(timezone.utc)
    featured_rank = case((CarListing.featured_until > now, 1), else_=0)
    boost_rank = case((CarListing.boost_until > now, 1), else_=0)

    if sort == ListingSort.price_asc:
        return query.order_by(asc(CarListing.price))
    if sort == ListingSort.price_desc:
        return query.order_by(desc(CarListing.price))
    if sort == ListingSort.year_desc:
        return query.order_by(desc(CarListing.year))
    if sort == ListingSort.mileage_asc:
        return query.order_by(nulls_last(asc(CarListing.mileage)))
    if sort == ListingSort.newest:
        return query.order_by(desc(CarListing.published_at))

    # promotion (default): featured → boost → published
    return query.order_by(
        desc(featured_rank),
        desc(boost_rank),
        desc(CarListing.boosted_at),
        desc(CarListing.published_at),
    )


def reorder_listings(listings: list, ids: list[int], sort: ListingSort) -> list:
    listing_map = {l.id: l for l in listings}
    ordered = [listing_map[i] for i in ids if i in listing_map]
    if sort != ListingSort.promotion:
        return ordered

    from app.services.promotion_helpers import promotion_priority

    ordered.sort(
        key=lambda l: (
            -promotion_priority(l),
            -(l.boosted_at.timestamp() if l.boosted_at else 0),
            -(l.published_at.timestamp() if l.published_at else 0),
        )
    )
    return ordered


def compute_facets(db: Session, params: ListingSearchParams) -> dict:
    now = datetime.now(timezone.utc)
    base = apply_listing_filters(db.query(CarListing), params, now)

    brand_rows = (
        base.join(CarBrand, CarListing.brand_id == CarBrand.id)
        .with_entities(CarBrand.id, CarBrand.name, func.count(CarListing.id))
        .group_by(CarBrand.id, CarBrand.name)
        .order_by(desc(func.count(CarListing.id)))
        .limit(12)
        .all()
    )
    body_rows = (
        base.filter(CarListing.body_type.isnot(None))
        .with_entities(CarListing.body_type, func.count(CarListing.id))
        .group_by(CarListing.body_type)
        .all()
    )
    province_rows = (
        base.with_entities(CarListing.province, func.count(CarListing.id))
        .group_by(CarListing.province)
        .order_by(desc(func.count(CarListing.id)))
        .limit(15)
        .all()
    )
    condition_rows = (
        base.with_entities(CarListing.condition, func.count(CarListing.id))
        .group_by(CarListing.condition)
        .all()
    )

    return {
        "brands": [{"id": r[0], "name": r[1], "count": r[2]} for r in brand_rows],
        "body_types": [{"value": r[0].value, "count": r[1]} for r in body_rows if r[0]],
        "provinces": [{"value": r[0], "count": r[1]} for r in province_rows if r[0]],
        "conditions": [{"value": r[0].value, "count": r[1]} for r in condition_rows if r[0]],
    }
