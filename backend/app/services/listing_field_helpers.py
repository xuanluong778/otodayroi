"""Listing field validation and SEO helpers."""

from datetime import date

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import CarBrand, CarListing, CarModel, User
from app.models.enums import CarCondition, SellerType


def validate_listing_fields(
    db: Session,
    *,
    brand_id: int | None = None,
    model_id: int | None = None,
    year: int | None = None,
    mileage: int | None = None,
    condition: CarCondition | None = None,
    seats: int | None = None,
    doors: int | None = None,
    inspection_valid_until: date | None = None,
) -> None:
    if brand_id is not None:
        if not db.query(CarBrand).filter(CarBrand.id == brand_id, CarBrand.is_active.is_(True)).first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Hãng xe không hợp lệ")

    if model_id is not None and brand_id is not None:
        model = (
            db.query(CarModel)
            .filter(CarModel.id == model_id, CarModel.brand_id == brand_id, CarModel.is_active.is_(True))
            .first()
        )
        if not model:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Dòng xe không khớp hãng")

    if year is not None and (year < 1990 or year > 2030):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Năm sản xuất không hợp lệ")

    if mileage is not None and mileage < 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Số km không hợp lệ")

    if condition == CarCondition.new and mileage is not None and mileage > 500:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Xe mới thường có số km rất thấp",
        )

    if seats is not None and (seats < 2 or seats > 16):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Số chỗ ngồi không hợp lệ")

    if doors is not None and (doors < 2 or doors > 6):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Số cửa không hợp lệ")

    if inspection_valid_until is not None and inspection_valid_until < date.today():
        pass  # allow expired inspection — buyer should know


def resolve_salon_profile_id(seller: User) -> int | None:
    profile = seller.seller_profile
    if profile and profile.seller_type == SellerType.salon:
        return profile.id
    return None


def resolve_salon_id(db: Session, seller: User) -> int | None:
    from app.models import Salon

    salon = db.query(Salon).filter(Salon.owner_user_id == seller.id).first()
    return salon.id if salon else None


def build_default_meta_title(listing: CarListing) -> str:
    brand = listing.brand.name if listing.brand else ""
    model = listing.model.name if listing.model else ""
    trim = f" {listing.trim}" if listing.trim else ""
    return f"{brand} {model}{trim} {listing.year} — {listing.province}".strip()


def build_default_meta_description(listing: CarListing) -> str:
    parts = [
        listing.title,
        f"Giá {listing.price:,}đ".replace(",", "."),
    ]
    if listing.mileage is not None:
        parts.append(f"{listing.mileage:,} km".replace(",", "."))
    if listing.description:
        parts.append(listing.description[:160])
    return " · ".join(parts)[:500]


def ensure_listing_seo(listing: CarListing) -> None:
    if not listing.meta_title:
        listing.meta_title = build_default_meta_title(listing)[:255]
    if not listing.meta_description:
        listing.meta_description = build_default_meta_description(listing)
