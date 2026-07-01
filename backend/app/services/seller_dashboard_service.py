from datetime import datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import CarListing, ListingPackage
from app.models.enums import LeadStatus, ListingStatus
from app.services.lead_service import LeadSearchParams, lead_service
from app.services.listing_service import listing_service
from app.services.promotion_helpers import is_boost_active, is_featured_active
from app.services.quota_service import quota_service

DESCRIPTION_MIN_LEN = 50
EXPIRING_DAYS = 7


class SellerDashboardService:
    def _contact_total(self, listing: CarListing) -> int:
        return (
            (listing.phone_click_count or 0)
            + (listing.zalo_click_count or 0)
            + (listing.contact_count or 0)
        )

    def _package_map(self, db: Session, listings: list[CarListing]) -> dict[int, str]:
        ids = {l.package_id for l in listings if l.package_id}
        if not ids:
            return {}
        rows = db.query(ListingPackage).filter(ListingPackage.id.in_(ids)).all()
        return {p.id: p.name for p in rows}

    def _brand_avg_prices(self, db: Session, brand_ids: set[int]) -> dict[int, float]:
        if not brand_ids:
            return {}
        rows = (
            db.query(CarListing.brand_id, func.avg(CarListing.price))
            .filter(
                CarListing.brand_id.in_(brand_ids),
                CarListing.status == ListingStatus.published,
            )
            .group_by(CarListing.brand_id)
            .all()
        )
        return {int(r[0]): float(r[1]) for r in rows if r[1]}

    def _listing_summary(self, listing: CarListing, pkg_map: dict[int, str], now: datetime) -> dict:
        primary = next((img.url for img in listing.images if img.is_primary), None)
        if not primary and listing.images:
            primary = listing.images[0].url
        return {
            "id": listing.id,
            "title": listing.title,
            "slug": listing.slug,
            "price": listing.price,
            "status": listing.status,
            "primary_image": primary,
            "view_count": listing.view_count or 0,
            "phone_click_count": listing.phone_click_count or 0,
            "zalo_click_count": listing.zalo_click_count or 0,
            "contact_count": listing.contact_count or 0,
            "total_contacts": self._contact_total(listing),
            "is_featured": is_featured_active(listing, now),
            "is_boosted": is_boost_active(listing, now),
            "package_name": pkg_map.get(listing.package_id) if listing.package_id else None,
            "expires_at": listing.expires_at,
            "created_at": listing.created_at,
            "updated_at": listing.updated_at,
        }

    def _quality_warnings(
        self, listings: list[CarListing], brand_avg: dict[int, float]
    ) -> list[dict]:
        warnings: list[dict] = []
        for listing in listings:
            if listing.status not in (
                ListingStatus.draft,
                ListingStatus.published,
                ListingStatus.pending_review,
                ListingStatus.changes_requested,
            ):
                continue

            if not listing.images:
                warnings.append(
                    {
                        "listing_id": listing.id,
                        "listing_title": listing.title,
                        "warning_type": "missing_images",
                        "message": "Tin chưa có ảnh — thêm ít nhất 1 ảnh để tăng lượt xem",
                        "severity": "warn",
                    }
                )

            if listing.mileage is None:
                warnings.append(
                    {
                        "listing_id": listing.id,
                        "listing_title": listing.title,
                        "warning_type": "missing_mileage",
                        "message": "Chưa nhập số km — buyer thường lọc theo odo",
                        "severity": "info",
                    }
                )

            desc_len = len((listing.description or "").strip())
            if desc_len < DESCRIPTION_MIN_LEN:
                warnings.append(
                    {
                        "listing_id": listing.id,
                        "listing_title": listing.title,
                        "warning_type": "short_description",
                        "message": f"Mô tả quá ngắn ({desc_len} ký tự) — nên từ {DESCRIPTION_MIN_LEN}+ ký tự",
                        "severity": "info",
                    }
                )

            if listing.registration_status is None:
                warnings.append(
                    {
                        "listing_id": listing.id,
                        "listing_title": listing.title,
                        "warning_type": "missing_registration",
                        "message": "Chưa cập nhật tình trạng giấy tờ/đăng kiểm",
                        "severity": "info",
                    }
                )

            avg = brand_avg.get(listing.brand_id)
            if avg and avg > 0 and listing.status == ListingStatus.published:
                ratio = listing.price / avg
                if ratio > 1.5:
                    warnings.append(
                        {
                            "listing_id": listing.id,
                            "listing_title": listing.title,
                            "warning_type": "price_high",
                            "message": "Giá cao hơn ~50% so với tin cùng hãng — có thể khó bán",
                            "severity": "warn",
                        }
                    )
                elif ratio < 0.5:
                    warnings.append(
                        {
                            "listing_id": listing.id,
                            "listing_title": listing.title,
                            "warning_type": "price_low",
                            "message": "Giá thấp hơn ~50% so với tin cùng hãng — kiểm tra lại",
                            "severity": "info",
                        }
                    )

        return warnings[:20]

    def get_overview(self, db: Session, seller_id: int) -> dict:
        now = datetime.now(timezone.utc)
        expiring_threshold = now + timedelta(days=EXPIRING_DAYS)

        listings = listing_service.get_seller_listings(db, seller_id)
        pkg_map = self._package_map(db, listings)
        brand_avg = self._brand_avg_prices(db, {l.brand_id for l in listings})

        published = [l for l in listings if l.status == ListingStatus.published]
        pending = [l for l in listings if l.status == ListingStatus.pending_review]
        expired = [l for l in listings if l.status == ListingStatus.expired]
        expiring_soon = [
            l
            for l in published
            if l.expires_at and l.expires_at <= expiring_threshold
        ]

        lead_stats = lead_service.get_stats(db, seller_id)

        snap = quota_service.get_quota_snapshot(db, seller_id)

        package_status = {
            "tier": snap["tier"],
            "has_subscription": snap["has_subscription"],
            "package_name": snap["package_name"],
            "package_slug": snap["package_slug"],
            "remaining_listings": snap["remaining_active_listings"],
            "max_listings": snap["max_active_listings"],
            "used_listings": snap["used_active_listings"],
            "days_remaining": snap["days_remaining"],
            "ends_at": snap["ends_at"],
            "boost_credits_remaining": snap["boost_credits_remaining"],
            "monthly_boost_credits": snap["monthly_boost_credits"],
            "max_images_per_listing": snap["max_images_per_listing"],
            "can_use_lead_crm": snap["can_use_lead_crm"],
            "can_create_salon_page": snap["can_create_salon_page"],
            "can_show_verified_badge": snap["can_show_verified_badge"],
            "has_basic_stats": snap["has_basic_stats"],
            "has_advanced_lead_reports": snap["has_advanced_lead_reports"],
            "promotion_priority_level": snap["promotion_priority_level"],
            "features": snap["features"],
        }

        stats = {
            "total_listings": len(listings),
            "active_listings": len(published),
            "pending_listings": len(pending),
            "published_listings": len(published),
            "expired_or_expiring": len(expired) + len(expiring_soon),
            "total_views": sum(l.view_count or 0 for l in listings),
            "total_phone_clicks": sum(l.phone_click_count or 0 for l in listings),
            "total_zalo_clicks": sum(l.zalo_click_count or 0 for l in listings),
            "total_contacts": sum(l.contact_count or 0 for l in listings),
            "total_engagement": sum(self._contact_total(l) for l in listings),
            "new_leads": lead_stats.get("new", 0),
        }

        sorted_listings = sorted(listings, key=lambda l: l.updated_at or l.created_at, reverse=True)
        recent_listings = [
            self._listing_summary(l, pkg_map, now) for l in sorted_listings[:12]
        ]

        recent_lead_params = LeadSearchParams(seller_id=seller_id, page=1, limit=5)
        recent_leads, _ = lead_service.list_leads(db, recent_lead_params)

        quality_warnings = self._quality_warnings(listings, brand_avg)

        return {
            "stats": stats,
            "package_status": package_status,
            "recent_listings": recent_listings,
            "recent_leads": recent_leads,
            "quality_warnings": quality_warnings,
        }


seller_dashboard_service = SellerDashboardService()
