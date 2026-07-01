"""Seed published sample car listings for UI/UX preview."""

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from slugify import slugify
from sqlalchemy.orm import joinedload

from app.core.security import get_password_hash
from app.database import SessionLocal
from app.models import CarBrand, CarImage, CarListing, CarModel, SellerProfile, User
from app.models.enums import (
    BodyType,
    CarCondition,
    CarOrigin,
    FuelType,
    ListingStatus,
    MaintenanceHistoryStatus,
    RegistrationStatus,
    SellerType,
    Transmission,
    TriStateStatus,
    UserRole,
)

DEMO_SELLER_EMAIL = "seller@demo.otodayroi.com"
DEMO_SELLER_PASSWORD = "demo123"
SAMPLE_SLUG_PREFIX = "mau-"

# Unsplash car photos (stable CDN URLs)
CAR_IMAGES = [
    "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1494976388531-d1058498beb8?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1542362567-b07e54358753?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1583121274602-3e2820c50d9d?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1616422285623-13ff0165333f?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1617814076666-85e9e1c0e2cf?w=800&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&q=80&auto=format&fit=crop",
]

SAMPLE_LISTINGS = [
    # --- Dưới 300 triệu ---
    {
        "brand": "Toyota",
        "model": "Vios",
        "title": "Toyota Vios 1.5E 2018 — Xe gia đình, bảo dưỡng định kỳ",
        "year": 2018,
        "price": 285_000_000,
        "mileage": 68_000,
        "province": "Hà Nội",
        "color": "Trắng",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": False,
        "boost": False,
    },
    {
        "brand": "Hyundai",
        "model": "Accent",
        "title": "Hyundai Accent 1.4 AT 2019 — Máy êm, nội thất sạch",
        "year": 2019,
        "price": 268_000_000,
        "mileage": 52_000,
        "province": "TP. Hồ Chí Minh",
        "color": "Bạc",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": True,
        "boost": True,
    },
    {
        "brand": "Kia",
        "model": "Morning",
        "title": "Kia Morning Deluxe 2017 — Tiết kiệm xăng, dễ lái phố",
        "year": 2017,
        "price": 195_000_000,
        "mileage": 74_000,
        "province": "Đà Nẵng",
        "color": "Đỏ",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": False,
        "boost": False,
    },
    {
        "brand": "Mazda",
        "model": "Mazda2",
        "title": "Mazda 2 1.5 Luxury 2018 — Thiết kế trẻ trung, zin 100%",
        "year": 2018,
        "price": 299_000_000,
        "mileage": 45_000,
        "province": "Cần Thơ",
        "color": "Xám",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": True,
        "boost": False,
    },
    {
        "brand": "Honda",
        "model": "City",
        "title": "Honda City 1.5 2016 — Bản full, camera lùi, cảm biến",
        "year": 2016,
        "price": 245_000_000,
        "mileage": 89_000,
        "province": "Bình Dương",
        "color": "Đen",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": False,
        "boost": True,
    },
    {
        "brand": "Toyota",
        "model": "Innova",
        "title": "Toyota Innova E 2015 — 7 chỗ, phù hợp kinh doanh/grab",
        "year": 2015,
        "price": 278_000_000,
        "mileage": 156_000,
        "province": "Đồng Nai",
        "color": "Trắng ngọc trai",
        "transmission": Transmission.manual,
        "fuel_type": FuelType.diesel,
        "featured": False,
        "boost": False,
    },
    # --- 300 - 500 triệu ---
    {
        "brand": "Toyota",
        "model": "Camry",
        "title": "Toyota Camry 2.5Q 2020 — Sedan hạng D, option đầy đủ",
        "year": 2020,
        "price": 485_000_000,
        "mileage": 38_000,
        "province": "Hà Nội",
        "color": "Đen",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": True,
        "boost": True,
    },
    {
        "brand": "Honda",
        "model": "CR-V",
        "title": "Honda CR-V G 2019 — SUV gia đình, 1 chủ từ đầu",
        "year": 2019,
        "price": 420_000_000,
        "mileage": 61_000,
        "province": "TP. Hồ Chí Minh",
        "color": "Trắng",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": True,
        "boost": False,
    },
    {
        "brand": "Mazda",
        "model": "CX-5",
        "title": "Mazda CX-5 2.5 Luxury 2021 — Còn bảo hành, nội thất da",
        "year": 2021,
        "price": 395_000_000,
        "mileage": 29_000,
        "province": "Hải Phòng",
        "color": "Đỏ",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": False,
        "boost": True,
    },
    {
        "brand": "Hyundai",
        "model": "Tucson",
        "title": "Hyundai Tucson 2.0 2020 — Bản cao cấp, sunroof",
        "year": 2020,
        "price": 365_000_000,
        "mileage": 47_000,
        "province": "Khánh Hòa",
        "color": "Xám",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.gasoline,
        "featured": False,
        "boost": False,
    },
    {
        "brand": "VinFast",
        "model": "VF8",
        "title": "VinFast VF8 Eco 2023 — Xe điện, pin khỏe, sạc nhanh",
        "year": 2023,
        "price": 499_000_000,
        "mileage": 18_000,
        "province": "Hà Nội",
        "color": "Xanh",
        "transmission": Transmission.automatic,
        "fuel_type": FuelType.electric,
        "featured": True,
        "boost": False,
    },
    {
        "brand": "Kia",
        "model": "Seltos",
        "title": "Kia Seltos 1.4 Turbo 2021 — Crossover trẻ, màn hình 10.25",
        "year": 2021,
        "price": 338_000_000,
        "mileage": 33_000,
        "province": "Lâm Đồng",
        "color": "Cam",
        "transmission": Transmission.dct,
        "fuel_type": FuelType.gasoline,
        "featured": False,
        "boost": False,
    },
]


def _get_or_create_demo_seller(db) -> User:
    user = db.query(User).filter(User.email == DEMO_SELLER_EMAIL).first()
    if user:
        profile = user.seller_profile
        if profile:
            profile.seller_type = SellerType.salon
            profile.zalo_phone = profile.zalo_phone or "0901234567"
            profile.company_name = profile.company_name or "Salon Ôtô Đây Rồi Demo"
        return user
    user = User(
        email=DEMO_SELLER_EMAIL,
        password_hash=get_password_hash(DEMO_SELLER_PASSWORD),
        full_name="Salon Ôtô Demo",
        phone="0901234567",
        role=UserRole.seller,
    )
    db.add(user)
    db.flush()
    db.add(
        SellerProfile(
            user_id=user.id,
            company_name="Salon Ôtô Đây Rồi Demo",
            province="TP. Hồ Chí Minh",
            description="Dữ liệu mẫu để xem giao diện — không phải tin thật.",
            seller_type=SellerType.salon,
            zalo_phone="0901234567",
        )
    )
    print(f"Created demo seller: {DEMO_SELLER_EMAIL} / {DEMO_SELLER_PASSWORD}")
    return user


def _resolve_brand_model(db, brand_name: str, model_name: str) -> tuple[CarBrand, CarModel]:
    brand = db.query(CarBrand).filter(CarBrand.name == brand_name).first()
    if not brand:
        raise RuntimeError(f"Brand not found: {brand_name}. Run `python scripts/seed.py` first.")
    model = (
        db.query(CarModel)
        .filter(CarModel.brand_id == brand.id, CarModel.name == model_name)
        .first()
    )
    if not model:
        raise RuntimeError(f"Model not found: {brand_name} {model_name}. Run seed.py first.")
    return brand, model


def seed_sample_listings():
    db = SessionLocal()
    now = datetime.now(timezone.utc)
    created = 0
    indexed = 0

    try:
        seller = _get_or_create_demo_seller(db)

        for idx, item in enumerate(SAMPLE_LISTINGS):
            brand, model = _resolve_brand_model(db, item["brand"], item["model"])
            base_slug = slugify(f"{SAMPLE_SLUG_PREFIX}{item['title'][:60]}")
            slug = base_slug[:280]

            existing = db.query(CarListing).filter(CarListing.slug == slug).first()
            profile = seller.seller_profile
            salon_id = profile.id if profile else None

            extra_defaults = {
                "trim": item.get("trim"),
                "origin": item.get("origin", CarOrigin.domestic),
                "body_type": item.get("body_type", BodyType.sedan),
                "seats": item.get("seats", 5),
                "doors": item.get("doors", 4),
                "district": item.get("district"),
                "registration_status": RegistrationStatus.valid,
                "accident_history_status": TriStateStatus.no,
                "flooded_status": TriStateStatus.no,
                "maintenance_history_status": MaintenanceHistoryStatus.available,
                "salon_profile_id": salon_id,
                "view_count": 120 + idx * 17,
                "favorite_count": 3 + idx,
            }

            if existing:
                listing = existing
                listing.status = ListingStatus.published
                listing.published_at = listing.published_at or (now - timedelta(days=idx))
                listing.expires_at = now + timedelta(days=60)
                listing.title = item["title"]
                listing.price = item["price"]
                listing.mileage = item["mileage"]
                listing.year = item["year"]
                listing.province = item["province"]
                if item["featured"]:
                    listing.featured_until = now + timedelta(days=14)
                else:
                    listing.featured_until = None
                if item["boost"]:
                    listing.boost_until = now + timedelta(days=7)
                    listing.boosted_at = now - timedelta(hours=idx)
                else:
                    listing.boost_until = None
                    listing.boosted_at = None
                for key, val in extra_defaults.items():
                    if val is not None:
                        setattr(listing, key, val)
                if not listing.images:
                    image_url = CAR_IMAGES[idx % len(CAR_IMAGES)]
                    db.add(
                        CarImage(
                            listing_id=listing.id,
                            url=image_url,
                            storage_key=f"sample/{slug}.jpg",
                            sort_order=0,
                            is_primary=True,
                        )
                    )
            else:
                listing = CarListing(
                    seller_id=seller.id,
                    salon_profile_id=salon_id,
                    brand_id=brand.id,
                    model_id=model.id,
                    title=item["title"],
                    slug=slug,
                    description=(
                        f"{item['title']}. Xe cũ chính chủ, máy gầm tốt, có thể xem xe tại {item['province']}. "
                        "Liên hệ để đặt lịch lái thử. (Tin mẫu phục vụ demo giao diện.)"
                    ),
                    year=item["year"],
                    price=item["price"],
                    mileage=item["mileage"],
                    condition=CarCondition.used,
                    transmission=item["transmission"],
                    fuel_type=item["fuel_type"],
                    province=item["province"],
                    color=item["color"],
                    status=ListingStatus.published,
                    published_at=now - timedelta(days=idx),
                    expires_at=now + timedelta(days=60),
                    **{k: v for k, v in extra_defaults.items() if v is not None},
                )
                if item["featured"]:
                    listing.featured_until = now + timedelta(days=14)
                if item["boost"]:
                    listing.boost_until = now + timedelta(days=7)
                    listing.boosted_at = now - timedelta(hours=idx)

                from app.services.listing_field_helpers import ensure_listing_seo

                ensure_listing_seo(listing)

                db.add(listing)
                db.flush()
                created += 1

                image_url = CAR_IMAGES[idx % len(CAR_IMAGES)]
                storage_key = f"sample/{slug}.jpg"
                db.add(
                    CarImage(
                        listing_id=listing.id,
                        url=image_url,
                        storage_key=storage_key,
                        sort_order=0,
                        is_primary=True,
                    )
                )
                # Thêm ảnh phụ cho một số tin
                if idx % 3 == 0:
                    db.add(
                        CarImage(
                            listing_id=listing.id,
                            url=CAR_IMAGES[(idx + 2) % len(CAR_IMAGES)],
                            storage_key=f"sample/{slug}-2.jpg",
                            sort_order=1,
                            is_primary=False,
                        )
                    )

            loaded = (
                db.query(CarListing)
                .options(
                    joinedload(CarListing.brand),
                    joinedload(CarListing.model),
                    joinedload(CarListing.images),
                )
                .filter(CarListing.id == listing.id)
                .first()
            )
            if loaded:
                indexed += 1

        db.commit()

        from app.models.enums import ListingStatus as LS
        from app.services.listing_service import listing_service
        from app.services.search_service import search_service

        published = (
            db.query(CarListing)
            .options(
                joinedload(CarListing.brand),
                joinedload(CarListing.model),
                joinedload(CarListing.images),
                joinedload(CarListing.seller),
            )
            .filter(CarListing.status == LS.published)
            .all()
        )
        reindexed = 0
        for listing in published:
            loaded = listing_service.get_by_id(db, listing.id)
            if loaded:
                try:
                    search_service.index_listing(loaded, db)
                    reindexed += 1
                except Exception as exc:
                    print(f"Index warning for listing {listing.id}: {exc}")

        print(f"Sample listings ready: {created} created, {len(published)} published in DB, {reindexed} reindexed.")
        print(f"Under 300M: {sum(1 for x in SAMPLE_LISTINGS if x['price'] < 300_000_000)} tin")
        print(f"300-500M: {sum(1 for x in SAMPLE_LISTINGS if 300_000_000 <= x['price'] <= 500_000_000)} tin")
    finally:
        db.close()


if __name__ == "__main__":
    seed_sample_listings()
