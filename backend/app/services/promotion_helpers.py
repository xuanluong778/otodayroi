"""Promotion helpers without service-layer imports (avoids circular imports)."""



from datetime import datetime, timezone



from app.models import CarListing





def is_featured_active(listing: CarListing, now: datetime | None = None) -> bool:

    now = now or datetime.now(timezone.utc)

    return listing.featured_until is not None and listing.featured_until > now





def is_boost_active(listing: CarListing, now: datetime | None = None) -> bool:

    now = now or datetime.now(timezone.utc)

    return listing.boost_until is not None and listing.boost_until > now





def is_home_pinned_active(listing: CarListing, now: datetime | None = None) -> bool:

    now = now or datetime.now(timezone.utc)

    pinned_until = getattr(listing, "home_pinned_until", None)

    return pinned_until is not None and pinned_until > now





def promotion_priority(

    listing: CarListing,

    now: datetime | None = None,

    seller_tier_priority: int = 0,

) -> int:

    now = now or datetime.now(timezone.utc)

    base = seller_tier_priority or 0

    if is_home_pinned_active(listing, now):

        return base + 4

    if is_featured_active(listing, now):

        return base + 3

    if is_boost_active(listing, now):

        return base + 1

    return base

