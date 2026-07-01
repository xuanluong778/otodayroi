from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.models import ListingPackage, Subscription
from app.models.enums import SubscriptionStatus
from app.services.quota_service import quota_service


class SubscriptionService:
    def get_active_subscription(self, db: Session, user_id: int) -> Subscription | None:
        return quota_service.get_active_subscription(db, user_id)

    def get_quota_info(self, db: Session, user_id: int) -> dict | None:
        snap = quota_service.get_quota_snapshot(db, user_id)
        if not snap["has_subscription"]:
            return {
                "subscription_id": None,
                "package_name": snap["package_name"],
                "package_slug": snap["package_slug"],
                "starts_at": None,
                "ends_at": None,
                "max_listings": snap["max_active_listings"],
                "used_listings": snap["used_active_listings"],
                "remaining_listings": snap["remaining_active_listings"],
                "tier": snap["tier"],
                "is_free_tier": True,
            }
        return {
            "subscription_id": snap["subscription_id"],
            "package_name": snap["package_name"],
            "package_slug": snap["package_slug"],
            "starts_at": snap["starts_at"],
            "ends_at": snap["ends_at"],
            "max_listings": snap["max_active_listings"],
            "used_listings": snap["used_active_listings"],
            "remaining_listings": snap["remaining_active_listings"],
            "tier": snap["tier"],
            "is_free_tier": False,
            "boost_credits_remaining": snap["boost_credits_remaining"],
            "monthly_boost_credits": snap["monthly_boost_credits"],
        }

    def can_use_subscription_slot(self, db: Session, user_id: int) -> bool:
        snap = quota_service.get_quota_snapshot(db, user_id)
        return snap["remaining_active_listings"] > 0 and snap["has_subscription"]

    def activate_subscription(
        self,
        db: Session,
        user_id: int,
        package: ListingPackage,
        *,
        source: str = "payment",
        duration_days: int | None = None,
    ) -> Subscription:
        now = datetime.now(timezone.utc)
        days = duration_days or package.duration_days or 30

        active = self.get_active_subscription(db, user_id)
        if active:
            active.status = SubscriptionStatus.expired

        sub = Subscription(
            user_id=user_id,
            package_id=package.id,
            status=SubscriptionStatus.active,
            starts_at=now,
            ends_at=now + timedelta(days=days),
            boost_credits_used=0,
        )
        db.add(sub)
        db.commit()
        db.refresh(sub)
        return sub


subscription_service = SubscriptionService()
