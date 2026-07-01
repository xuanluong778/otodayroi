from datetime import datetime, timedelta, timezone

from slugify import slugify
from sqlalchemy.orm import Session, joinedload

from app.models import CarBrand, CarImage, CarListing, CarModel, SellerProfile, User
from app.models.enums import ListingStatus, UserRole
from app.schemas import ListingCreate, ListingSearchParams, ListingUpdate
from app.services.listing_field_helpers import (
    ensure_listing_seo,
    resolve_salon_id,
    resolve_salon_profile_id,
    validate_listing_fields,
)
from app.services.cache_service import CACHE_TTL_FILTERS, CACHE_TTL_LISTINGS, cache_service
from app.services.search_service import search_service


class AuthService:
    def register(self, db: Session, email: str, password_hash: str, full_name: str, phone: str | None) -> User:
        user = User(
            email=email,
            password_hash=password_hash,
            full_name=full_name,
            phone=phone,
            role=UserRole.seller,
        )
        db.add(user)
        db.flush()
        db.add(SellerProfile(user_id=user.id))
        db.commit()
        db.refresh(user)
        return user

    def get_by_email(self, db: Session, email: str) -> User | None:
        return db.query(User).filter(User.email == email).first()


class ListingService:
    LISTING_EXPIRE_DAYS = 30

    def _generate_slug(self, db: Session, title: str, listing_id: int | None = None) -> str:
        base = slugify(title, max_length=200)
        slug = base
        counter = 1
        while db.query(CarListing).filter(CarListing.slug == slug).first():
            slug = f"{base}-{counter}"
            counter += 1
        if listing_id:
            slug = f"{slug}-{listing_id}"
        return slug

    def create(self, db: Session, seller: User, data: ListingCreate) -> CarListing:
        from app.services.quota_service import QuotaExceededError, quota_service

        try:
            quota_service.assert_can_create_listing(db, seller.id)
        except QuotaExceededError as exc:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail={"code": exc.code, "message": exc.message},
            ) from exc
        validate_listing_fields(
            db,
            brand_id=data.brand_id,
            model_id=data.model_id,
            year=data.year,
            mileage=data.mileage,
            condition=data.condition,
            seats=data.seats,
            doors=data.doors,
            inspection_valid_until=data.inspection_valid_until,
        )
        payload = data.model_dump(exclude_none=True)
        listing = CarListing(
            seller_id=seller.id,
            salon_profile_id=resolve_salon_profile_id(seller),
            salon_id=resolve_salon_id(db, seller),
            slug="temp",
            status=ListingStatus.draft,
            **payload,
        )
        db.add(listing)
        db.flush()
        listing.slug = self._generate_slug(db, data.title, listing.id)
        ensure_listing_seo(listing)
        db.commit()
        db.refresh(listing)
        return listing

    def update(self, db: Session, listing: CarListing, data: ListingUpdate) -> CarListing:
        update_data = data.model_dump(exclude_unset=True)
        merged_brand_id = update_data.get("brand_id", listing.brand_id)
        merged_model_id = update_data.get("model_id", listing.model_id)
        validate_listing_fields(
            db,
            brand_id=merged_brand_id if ("brand_id" in update_data or "model_id" in update_data) else None,
            model_id=merged_model_id if ("brand_id" in update_data or "model_id" in update_data) else None,
            year=update_data.get("year"),
            mileage=update_data.get("mileage"),
            condition=update_data.get("condition", listing.condition),
            seats=update_data.get("seats"),
            doors=update_data.get("doors"),
            inspection_valid_until=update_data.get("inspection_valid_until"),
        )
        for key, value in update_data.items():
            setattr(listing, key, value)
        if "title" in update_data:
            listing.slug = self._generate_slug(db, listing.title, listing.id)
        ensure_listing_seo(listing)
        db.commit()
        db.refresh(listing)
        return listing

    def submit_for_review(self, db: Session, listing: CarListing) -> CarListing:
        from app.services.payment_service import payment_service

        ok, msg = payment_service.can_submit_listing(db, listing)
        if not ok:
            from fastapi import HTTPException, status

            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
        listing.status = ListingStatus.pending_review
        db.commit()
        db.refresh(listing)
        cache_service.delete_pattern("listings:*")
        return listing

    def approve(self, db: Session, listing: CarListing) -> CarListing:
        now = datetime.now(timezone.utc)
        listing.status = ListingStatus.published
        listing.published_at = now
        listing.expires_at = now + timedelta(days=self.LISTING_EXPIRE_DAYS)
        listing.rejection_reason = None
        ensure_listing_seo(listing)
        db.commit()
        db.refresh(listing)
        listing = self.get_by_id(db, listing.id)
        if listing:
            search_service.index_listing(listing, db)
        cache_service.delete_pattern("listings:*")
        cache_service.delete_pattern("filters:*")
        return listing

    def reject(self, db: Session, listing: CarListing, reason: str) -> CarListing:
        listing.status = ListingStatus.rejected
        listing.rejection_reason = reason
        db.commit()
        db.refresh(listing)
        search_service.remove_listing(listing.id)
        cache_service.delete_pattern("listings:*")
        return listing

    def request_changes(self, db: Session, listing: CarListing, reason: str) -> CarListing:
        listing.status = ListingStatus.changes_requested
        listing.rejection_reason = reason
        db.commit()
        db.refresh(listing)
        search_service.remove_listing(listing.id)
        cache_service.delete_pattern("listings:*")
        return listing

    def _listing_load_options(self):
        return (
            joinedload(CarListing.brand),
            joinedload(CarListing.model),
            joinedload(CarListing.images),
            joinedload(CarListing.seller).joinedload(User.seller_profile),
            joinedload(CarListing.salon),
        )

    def get_by_id(self, db: Session, listing_id: int) -> CarListing | None:
        return (
            db.query(CarListing)
            .options(*self._listing_load_options())
            .filter(CarListing.id == listing_id)
            .first()
        )

    def get_by_slug(self, db: Session, slug: str) -> CarListing | None:
        return (
            db.query(CarListing)
            .options(*self._listing_load_options())
            .filter(CarListing.slug == slug, CarListing.status == ListingStatus.published)
            .first()
        )

    def get_seller_listings(self, db: Session, seller_id: int) -> list[CarListing]:
        return (
            db.query(CarListing)
            .options(joinedload(CarListing.brand), joinedload(CarListing.model), joinedload(CarListing.images))
            .filter(CarListing.seller_id == seller_id)
            .order_by(CarListing.created_at.desc())
            .all()
        )

    def get_pending_listings(self, db: Session) -> list[CarListing]:
        return (
            db.query(CarListing)
            .options(*self._listing_load_options())
            .filter(CarListing.status == ListingStatus.pending_review)
            .order_by(CarListing.created_at.asc())
            .all()
        )

    def add_image(
        self,
        db: Session,
        listing: CarListing,
        url: str,
        storage_key: str,
        is_primary: bool = False,
    ) -> CarImage:
        sort_order = len(listing.images)
        if is_primary or sort_order == 0:
            for img in listing.images:
                img.is_primary = False
            is_primary = True

        image = CarImage(
            listing_id=listing.id,
            url=url,
            storage_key=storage_key,
            sort_order=sort_order,
            is_primary=is_primary,
        )
        db.add(image)
        db.commit()
        db.refresh(image)

        cache_service.enqueue("image_processing", {"listing_id": listing.id, "image_id": image.id})
        return image

    def search_published(self, db: Session, params: ListingSearchParams) -> tuple[list[CarListing], int, dict]:
        from datetime import datetime, timezone

        from app.services.promotion_service import promotion_service
        from app.services.search_helpers import (
            apply_listing_filters,
            apply_listing_sort,
            compute_facets,
            reorder_listings,
        )

        promotion_service.expire_stale_promotions(db)
        now = datetime.now(timezone.utc)

        cache_key = f"listings:search:{params.model_dump_json()}"
        cached = cache_service.get(cache_key)
        if cached:
            ids = cached.get("ids", [])
            total = cached.get("total", 0)
            facets = compute_facets(db, params)
            if not ids:
                return [], total, facets
            listings = (
                db.query(CarListing)
                .options(*self._listing_load_options())
                .filter(CarListing.id.in_(ids), CarListing.status == ListingStatus.published)
                .all()
            )
            ordered = reorder_listings(listings, ids, params.sort)
            return ordered, total, facets

        hits, total = search_service.search(params)
        facets = compute_facets(db, params)
        if hits:
            ids = [h["id"] for h in hits]
            cache_service.set(cache_key, {"ids": ids, "total": total}, CACHE_TTL_LISTINGS)
            listings = (
                db.query(CarListing)
                .options(*self._listing_load_options())
                .filter(CarListing.id.in_(ids), CarListing.status == ListingStatus.published)
                .all()
            )
            ordered = reorder_listings(listings, ids, params.sort)
            return ordered, total, facets

        query = apply_listing_filters(
            db.query(CarListing).options(*self._listing_load_options()),
            params,
            now,
        )
        if params.q:
            q = f"%{params.q.strip()}%"
            query = query.filter(
                CarListing.title.ilike(q)
                | CarListing.description.ilike(q)
            )

        total = query.count()
        listings = (
            apply_listing_sort(query, params.sort, now)
            .offset((params.page - 1) * params.limit)
            .limit(params.limit)
            .all()
        )
        return listings, total, facets

    def get_filter_options(self, db: Session) -> dict:
        cache_key = "filters:popular"
        cached = cache_service.get(cache_key)
        if cached:
            return cached

        brands = db.query(CarBrand).filter(CarBrand.is_active.is_(True)).order_by(CarBrand.name).all()
        provinces = (
            db.query(CarListing.province)
            .filter(CarListing.status == ListingStatus.published)
            .distinct()
            .all()
        )
        result = {
            "brands": [{"id": b.id, "name": b.name, "slug": b.slug} for b in brands],
            "provinces": sorted([p[0] for p in provinces if p[0]]),
        }
        cache_service.set(cache_key, result, CACHE_TTL_FILTERS)
        return result

    def track_event(
        self,
        db: Session,
        listing_id: int,
        event_type: str,
        buyer: User | None = None,
        buyer_name: str | None = None,
        buyer_phone: str | None = None,
        buyer_email: str | None = None,
        message: str | None = None,
    ) -> CarListing | None:
        from app.services.lead_service import lead_service

        listing = db.query(CarListing).filter(CarListing.id == listing_id).first()
        if not listing or listing.status != ListingStatus.published:
            return None

        lead_service.create_from_track(
            db,
            listing,
            event_type,
            buyer=buyer,
            buyer_name=buyer_name,
            buyer_phone=buyer_phone,
            buyer_email=buyer_email,
            message=message,
        )
        db.refresh(listing)
        return listing

    def get_similar_listings(self, db: Session, listing: CarListing, limit: int = 6) -> list[CarListing]:
        from sqlalchemy import case, desc, or_

        price_min = int(listing.price * 0.8)
        price_max = int(listing.price * 1.2)
        province_rank = case((CarListing.province == listing.province, 1), else_=0)

        return (
            db.query(CarListing)
            .options(*self._listing_load_options())
            .filter(
                CarListing.status == ListingStatus.published,
                CarListing.id != listing.id,
                CarListing.price >= price_min,
                CarListing.price <= price_max,
                or_(
                    CarListing.brand_id == listing.brand_id,
                    CarListing.model_id == listing.model_id,
                ),
            )
            .order_by(
                desc(province_rank),
                desc(CarListing.published_at),
            )
            .limit(limit)
            .all()
        )

    def get_compare_listings(self, db: Session, listing_ids: list[int]) -> list[CarListing]:
        if not listing_ids:
            return []
        unique_ids = list(dict.fromkeys(listing_ids))[:4]
        listings = (
            db.query(CarListing)
            .options(*self._listing_load_options())
            .filter(
                CarListing.id.in_(unique_ids),
                CarListing.status == ListingStatus.published,
            )
            .all()
        )
        listing_map = {l.id: l for l in listings}
        return [listing_map[i] for i in unique_ids if i in listing_map]


auth_service = AuthService()
listing_service = ListingService()
