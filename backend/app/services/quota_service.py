"""Seller/salon quota and entitlements."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models import CarListing, ListingPackage, Subscription
from app.models.enums import ListingStatus, PackageType, SubscriptionStatus
from app.schemas.package_features import FREE_TIER_FEATURES, PackageFeatures, merge_package_features

ACTIVE_LISTING_STATUSES = (
    ListingStatus.draft,
    ListingStatus.pending_review,
    ListingStatus.changes_requested,
    ListingStatus.published,
)


class QuotaExceededError(Exception):
    def __init__(self, code: str, message: str):
        self.code = code
        self.message = message
        super().__init__(message)


class QuotaService:
    def get_active_subscription(self, db: Session, user_id: int) -> Subscription | None:
        now = datetime.now(timezone.utc)
        return (
            db.query(Subscription)
            .options(joinedload(Subscription.package))
            .filter(
                Subscription.user_id == user_id,
                Subscription.status == SubscriptionStatus.active,
                Subscription.ends_at > now,
            )
            .order_by(Subscription.ends_at.desc())
            .first()
        )

    def get_effective_features(self, db: Session, user_id: int) -> PackageFeatures:
        sub = self.get_active_subscription(db, user_id)
        if sub and sub.package:
            features = merge_package_features(sub.package.features)
            if sub.package.max_listings is not None:
                features = features.model_copy(update={"max_active_listings": sub.package.max_listings})
            return features
        return FREE_TIER_FEATURES

    def count_active_listings(self, db: Session, user_id: int) -> int:
        return (
            db.query(func.count(CarListing.id))
            .filter(
                CarListing.seller_id == user_id,
                CarListing.status.in_(ACTIVE_LISTING_STATUSES),
            )
            .scalar()
            or 0
        )

    def get_boost_credits(self, db: Session, user_id: int) -> tuple[int, int, int]:
        """Returns (total, used, remaining) monthly boost credits."""
        sub = self.get_active_subscription(db, user_id)
        if not sub or not sub.package:
            return 0, 0, 0
        features = merge_package_features(sub.package.features)
        total = features.monthly_boost_credits
        used = sub.boost_credits_used or 0
        return total, used, max(0, total - used)

    def get_quota_snapshot(self, db: Session, user_id: int) -> dict:
        features = self.get_effective_features(db, user_id)
        sub = self.get_active_subscription(db, user_id)
        used_listings = self.count_active_listings(db, user_id)
        max_listings = features.max_active_listings
        boost_total, boost_used, boost_remaining = self.get_boost_credits(db, user_id)

        now = datetime.now(timezone.utc)
        days_remaining = None
        ends_at = None
        if sub:
            ends_at = sub.ends_at
            if ends_at.tzinfo is None:
                ends_at = ends_at.replace(tzinfo=timezone.utc)
            days_remaining = max(0, (ends_at - now).days)

        return {
            "tier": features.tier or "free",
            "has_subscription": sub is not None,
            "subscription_id": sub.id if sub else None,
            "package_name": sub.package.name if sub and sub.package else "Gói Free",
            "package_slug": sub.package.slug if sub and sub.package else "goi-free",
            "starts_at": sub.starts_at if sub else None,
            "ends_at": ends_at,
            "days_remaining": days_remaining,
            "max_active_listings": max_listings,
            "used_active_listings": used_listings,
            "remaining_active_listings": max(0, max_listings - used_listings),
            "max_images_per_listing": features.max_images_per_listing,
            "monthly_boost_credits": boost_total,
            "boost_credits_used": boost_used,
            "boost_credits_remaining": boost_remaining,
            "can_use_lead_crm": features.can_use_lead_crm,
            "can_create_salon_page": features.can_create_salon_page,
            "can_show_verified_badge": features.can_show_verified_badge,
            "promotion_priority_level": features.promotion_priority_level,
            "has_basic_stats": features.has_basic_stats,
            "has_advanced_lead_reports": features.has_advanced_lead_reports,
            "features": features.model_dump(),
        }

    def get_promotion_priority_level(self, db: Session, user_id: int) -> int:
        return self.get_effective_features(db, user_id).promotion_priority_level

    def assert_can_create_listing(self, db: Session, user_id: int) -> None:
        snap = self.get_quota_snapshot(db, user_id)
        if snap["remaining_active_listings"] <= 0:
            raise QuotaExceededError(
                "listing_quota_exceeded",
                f"Bạn đã dùng {snap['used_active_listings']}/{snap['max_active_listings']} tin. "
                "Nâng cấp gói để đăng thêm tin.",
            )

    def assert_can_add_image(self, db: Session, user_id: int, listing: CarListing) -> None:
        features = self.get_effective_features(db, user_id)
        current = len(listing.images) if listing.images else 0
        if current >= features.max_images_per_listing:
            raise QuotaExceededError(
                "image_quota_exceeded",
                f"Tối đa {features.max_images_per_listing} ảnh/tin với gói hiện tại. Nâng cấp để tải thêm ảnh.",
            )

    def assert_can_use_lead_crm(self, db: Session, user_id: int) -> None:
        if not self.get_effective_features(db, user_id).can_use_lead_crm:
            raise QuotaExceededError(
                "lead_crm_locked",
                "CRM lead chỉ có trong gói Salon Pro trở lên. Vui lòng nâng cấp gói.",
            )

    def assert_can_create_salon_page(self, db: Session, user_id: int) -> None:
        if not self.get_effective_features(db, user_id).can_create_salon_page:
            raise QuotaExceededError(
                "salon_page_locked",
                "Trang salon chỉ có trong gói Salon Pro trở lên. Vui lòng nâng cấp gói.",
            )

    def can_use_boost_credit(self, db: Session, user_id: int) -> bool:
        _, _, remaining = self.get_boost_credits(db, user_id)
        return remaining > 0

    def consume_boost_credit(self, db: Session, user_id: int) -> None:
        sub = self.get_active_subscription(db, user_id)
        if not sub:
            raise QuotaExceededError(
                "boost_credit_unavailable",
                "Không còn lượt đẩy tin miễn phí. Mua thêm gói đẩy tin hoặc nâng cấp gói salon.",
            )
        total, used, remaining = self.get_boost_credits(db, user_id)
        if remaining <= 0:
            raise QuotaExceededError(
                "boost_credit_exceeded",
                f"Đã dùng hết {total} lượt đẩy tin/tháng. Mua thêm gói đẩy tin để tiếp tục.",
            )
        sub.boost_credits_used = used + 1
        db.commit()

    def can_show_verified_badge(self, db: Session, user_id: int) -> bool:
        return self.get_effective_features(db, user_id).can_show_verified_badge


quota_service = QuotaService()
