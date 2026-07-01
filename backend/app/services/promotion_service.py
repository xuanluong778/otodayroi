import logging

import re

from datetime import datetime, timedelta, timezone



from sqlalchemy.orm import Session



from app.models import CarListing, ListingPackage, Payment

from app.models.enums import ListingStatus, PackageType, PaymentStatus

from app.schemas.package_features import merge_package_features

from app.services.cache_service import cache_service

from app.services.promotion_helpers import (

    is_boost_active,

    is_featured_active,

    promotion_priority,

)

from app.services.quota_service import QuotaExceededError, quota_service



logger = logging.getLogger(__name__)



PACKAGE_SLUGS = {

    "tin-thuong": PackageType.per_listing,

    "tin-noi-bat": PackageType.featured,

    "day-tin-3-ngay": PackageType.boost,

    "day-tin-7-ngay": PackageType.boost,

    "goi-salon-thang": PackageType.monthly,

    "goi-free": PackageType.monthly,

    "goi-basic-seller": PackageType.monthly,

    "goi-salon-pro": PackageType.monthly,

    "goi-salon-vip": PackageType.monthly,

    "ghim-trang-chu": PackageType.home_pin,

}





class PromotionService:

    def now(self) -> datetime:

        return datetime.now(timezone.utc)



    def is_featured_active(self, listing: CarListing, now: datetime | None = None) -> bool:

        return is_featured_active(listing, now)



    def is_boost_active(self, listing: CarListing, now: datetime | None = None) -> bool:

        return is_boost_active(listing, now)



    def promotion_priority(

        self, listing: CarListing, now: datetime | None = None, seller_tier_priority: int = 0

    ) -> int:

        return promotion_priority(listing, now, seller_tier_priority)



    def expire_stale_promotions(self, db: Session) -> int:

        """Clear expired featured/boost/home pin and reindex affected published listings."""

        now = self.now()

        stale = (

            db.query(CarListing)

            .filter(

                CarListing.status == ListingStatus.published,

                (

                    (CarListing.featured_until.isnot(None) & (CarListing.featured_until <= now))

                    | (CarListing.boost_until.isnot(None) & (CarListing.boost_until <= now))

                    | (CarListing.home_pinned_until.isnot(None) & (CarListing.home_pinned_until <= now))

                ),

            )

            .all()

        )

        count = 0

        for listing in stale:

            changed = False

            if listing.featured_until and listing.featured_until <= now:

                listing.featured_until = None

                changed = True

            if listing.boost_until and listing.boost_until <= now:

                listing.boost_until = None

                listing.boosted_at = None

                changed = True

            if listing.home_pinned_until and listing.home_pinned_until <= now:

                listing.home_pinned_until = None

                changed = True

            if changed:

                count += 1

        if count:

            db.commit()

            from app.services.listing_service import listing_service

            from app.services.search_service import search_service



            for listing in stale:

                loaded = listing_service.get_by_id(db, listing.id)

                if loaded and loaded.status == ListingStatus.published:

                    search_service.index_listing(loaded, db)

            cache_service.delete_pattern("listings:*")

        return count



    def apply_package_to_listing(

        self, db: Session, listing: CarListing, package: ListingPackage

    ) -> CarListing:

        now = self.now()

        listing.package_id = package.id

        features = merge_package_features(package.features)



        if package.package_type == PackageType.per_listing:

            if package.duration_days:

                listing.expires_at = now + timedelta(days=package.duration_days)



        elif package.package_type == PackageType.featured:

            days = package.duration_days or features.featured_days or 14

            listing.featured_until = now + timedelta(days=days)



        elif package.package_type == PackageType.boost:

            days = package.duration_days or features.boost_days or 3

            listing.boost_until = now + timedelta(days=days)

            listing.boosted_at = now



        elif package.package_type == PackageType.home_pin:

            days = package.duration_days or features.home_pin_days or 7

            listing.home_pinned_until = now + timedelta(days=days)

            listing.featured_until = now + timedelta(days=days)



        db.commit()

        db.refresh(listing)

        self._reindex_listing(db, listing)

        return listing



    def apply_boost_with_credit(self, db: Session, listing: CarListing, days: int = 3) -> CarListing:

        quota_service.consume_boost_credit(db, listing.seller_id)

        now = self.now()

        listing.boost_until = now + timedelta(days=days)

        listing.boosted_at = now

        db.commit()

        db.refresh(listing)

        self._reindex_listing(db, listing)

        return listing



    def _reindex_listing(self, db: Session, listing: CarListing) -> None:

        from app.services.listing_service import listing_service

        from app.services.search_service import search_service



        loaded = listing_service.get_by_id(db, listing.id)

        if loaded and loaded.status == ListingStatus.published:

            search_service.index_listing(loaded, db)

        cache_service.delete_pattern("listings:*")



    def fulfill_payment(self, db: Session, payment: Payment) -> None:

        from app.services.subscription_service import subscription_service



        meta = payment.metadata_ or {}

        package_id = meta.get("package_id") or payment.reference_id

        listing_id = meta.get("listing_id")

        package = db.query(ListingPackage).filter(ListingPackage.id == package_id).first()

        if not package:

            logger.warning("Package not found for payment %s", payment.id)

            return



        payment.metadata_ = {

            **meta,

            "fulfilled_at": self.now().isoformat(),

            "package_slug": package.slug,

            "package_type": package.package_type.value,

        }

        db.commit()



        if package.package_type == PackageType.monthly:

            subscription_service.activate_subscription(db, payment.user_id, package)

            return



        if listing_id:

            from app.services.listing_service import listing_service



            listing = listing_service.get_by_id(db, listing_id)

            if listing and listing.seller_id == payment.user_id:

                self.apply_package_to_listing(db, listing, package)



    def find_payment_by_code(self, db: Session, text: str | None) -> Payment | None:

        if not text:

            return None

        match = re.search(r"ODR(\d{6,})", text.upper())

        if not match:

            return None

        code = f"ODR{match.group(1)}"

        return db.query(Payment).filter(Payment.payment_code == code).first()





promotion_service = PromotionService()

