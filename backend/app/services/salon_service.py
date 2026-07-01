import re
import unicodedata
from datetime import datetime, timezone

from sqlalchemy.orm import Session, joinedload

from app.models import CarListing, Salon, SellerProfile, User
from app.models.enums import BusinessLicenseStatus, ListingStatus, SellerType
from app.schemas import SalonListingsSearchParams, SalonUpdate


def _slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text)
    text = text.encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^a-zA-Z0-9\s-]", "", text).lower()
    text = re.sub(r"[\s_-]+", "-", text).strip("-")
    return text or "salon"


class SalonService:
    def _unique_slug(self, db: Session, base: str, exclude_id: int | None = None) -> str:
        slug = _slugify(base)[:200]
        candidate = slug
        n = 1
        while True:
            q = db.query(Salon).filter(Salon.slug == candidate)
            if exclude_id:
                q = q.filter(Salon.id != exclude_id)
            if not q.first():
                return candidate
            n += 1
            candidate = f"{slug}-{n}"

    def get_by_owner(self, db: Session, user_id: int) -> Salon | None:
        return (
            db.query(Salon)
            .options(joinedload(Salon.owner))
            .filter(Salon.owner_user_id == user_id)
            .first()
        )

    def get_by_slug(self, db: Session, slug: str) -> Salon | None:
        return (
            db.query(Salon)
            .options(joinedload(Salon.owner))
            .filter(Salon.slug == slug)
            .first()
        )

    def get_by_id(self, db: Session, salon_id: int) -> Salon | None:
        return db.query(Salon).filter(Salon.id == salon_id).first()

    def list_all(self, db: Session, page: int = 1, limit: int = 20) -> tuple[list[Salon], int]:
        query = db.query(Salon).options(joinedload(Salon.owner))
        total = query.count()
        items = (
            query.order_by(Salon.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
            .all()
        )
        return items, total

    def ensure_seller_profile(self, db: Session, user: User) -> SellerProfile:
        profile = user.seller_profile
        if not profile:
            profile = SellerProfile(user_id=user.id)
            db.add(profile)
            db.flush()
        return profile

    def create_or_update(self, db: Session, user: User, data: SalonUpdate) -> Salon:
        salon = self.get_by_owner(db, user.id)
        profile = self.ensure_seller_profile(db, user)
        profile.seller_type = SellerType.salon

        payload = data.model_dump(exclude_unset=True)
        if salon is None:
            name = payload.get("name") or profile.company_name or user.full_name
            salon = Salon(
                owner_user_id=user.id,
                name=name,
                slug=self._unique_slug(db, name),
                phone=payload.get("phone") or user.phone,
                zalo_phone=payload.get("zalo_phone") or profile.zalo_phone,
                address=payload.get("address") or profile.address,
                province=payload.get("province") or profile.province,
                district=payload.get("district"),
                description=payload.get("description") or profile.description,
                business_license_status=BusinessLicenseStatus.unverified,
                is_verified=False,
            )
            db.add(salon)
        else:
            for key, value in payload.items():
                if key == "name" and value:
                    salon.name = value
                    if "slug" not in payload:
                        salon.slug = self._unique_slug(db, value, salon.id)
                elif value is not None:
                    setattr(salon, key, value)

        if salon.name and salon.business_license_status == BusinessLicenseStatus.unverified:
            if salon.address and salon.province and salon.phone:
                salon.business_license_status = BusinessLicenseStatus.pending

        profile.company_name = salon.name
        profile.address = salon.address
        profile.province = salon.province
        profile.description = salon.description
        profile.zalo_phone = salon.zalo_phone

        db.commit()
        db.refresh(salon)
        self._sync_listings_salon_id(db, user.id, salon.id)
        return salon

    def _sync_listings_salon_id(self, db: Session, seller_id: int, salon_id: int) -> None:
        db.query(CarListing).filter(CarListing.seller_id == seller_id).update(
            {"salon_id": salon_id},
            synchronize_session=False,
        )
        db.commit()

    def resolve_salon_id(self, db: Session, seller: User) -> int | None:
        salon = self.get_by_owner(db, seller.id)
        return salon.id if salon else None

    def verify(self, db: Session, salon: Salon) -> Salon:
        now = datetime.now(timezone.utc)
        salon.is_verified = True
        salon.business_license_status = BusinessLicenseStatus.verified
        salon.verified_at = now
        db.commit()
        db.refresh(salon)
        return salon

    def reject(self, db: Session, salon: Salon, reason: str | None = None) -> Salon:
        salon.is_verified = False
        salon.business_license_status = BusinessLicenseStatus.rejected
        salon.verified_at = None
        db.commit()
        db.refresh(salon)
        return salon

    def search_listings(
        self, db: Session, salon: Salon, params: SalonListingsSearchParams
    ) -> tuple[list[CarListing], int]:
        from app.services.listing_service import listing_service

        query = (
            db.query(CarListing)
            .options(*listing_service._listing_load_options())
            .filter(
                CarListing.salon_id == salon.id,
                CarListing.status == ListingStatus.published,
            )
        )
        if params.brand_id:
            query = query.filter(CarListing.brand_id == params.brand_id)
        if params.price_min:
            query = query.filter(CarListing.price >= params.price_min)
        if params.price_max:
            query = query.filter(CarListing.price <= params.price_max)
        if params.q:
            term = f"%{params.q.strip()}%"
            query = query.filter(CarListing.title.ilike(term))

        total = query.count()
        listings = (
            query.order_by(CarListing.published_at.desc().nullslast(), CarListing.created_at.desc())
            .offset((params.page - 1) * params.limit)
            .limit(params.limit)
            .all()
        )
        return listings, total

    def update_image(self, db: Session, salon: Salon, field: str, url: str) -> Salon:
        if field == "logo":
            salon.logo_url = url
        elif field == "cover":
            salon.cover_url = url
        db.commit()
        db.refresh(salon)
        return salon


salon_service = SalonService()
