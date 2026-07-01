"""Listing quality scoring and duplicate heuristics for admin moderation."""

from __future__ import annotations

import re
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.models import CarListing
from app.models.enums import ListingStatus, MaintenanceHistoryStatus, RegistrationStatus

DESCRIPTION_MIN_LEN = 50
DESCRIPTION_GOOD_LEN = 150
PRICE_MIN_VALID = 10_000_000
PRICE_MAX_VALID = 10_000_000_000

INTERIOR_KEYWORDS = ("noithat", "nội thất", "interior", "inside", "cabin", "dashboard")
EXTERIOR_KEYWORDS = ("ngoai", "ngoại", "exterior", "outside", "thanxe", "body")


@dataclass
class ListingQualityResult:
    quality_score: int
    quality_warnings: list[dict]
    suspected_duplicate: bool
    duplicate_of_id: int | None


class ListingQualityService:
    def _primary_image(self, listing: CarListing) -> str | None:
        primary = next((img.url for img in listing.images if img.is_primary), None)
        if not primary and listing.images:
            primary = listing.images[0].url
        return primary

    def _has_image_category(self, listing: CarListing, keywords: tuple[str, ...]) -> bool:
        for img in listing.images:
            hay = f"{img.url} {img.storage_key}".lower()
            if any(kw in hay for kw in keywords):
                return True
        return False

    def _brand_avg_price(self, db: Session, brand_id: int) -> float | None:
        from sqlalchemy import func

        avg = (
            db.query(func.avg(CarListing.price))
            .filter(
                CarListing.brand_id == brand_id,
                CarListing.status == ListingStatus.published,
            )
            .scalar()
        )
        return float(avg) if avg else None

    def _normalize_title(self, title: str) -> str:
        t = title.lower().strip()
        t = re.sub(r"[^\w\s]", " ", t, flags=re.UNICODE)
        return re.sub(r"\s+", " ", t)

    def _title_similarity(self, a: str, b: str) -> float:
        wa = set(self._normalize_title(a).split())
        wb = set(self._normalize_title(b).split())
        if not wa or not wb:
            return 0.0
        return len(wa & wb) / len(wa | wb)

    def find_duplicate_match(
        self, db: Session, listing: CarListing, peer_listings: list[CarListing] | None = None
    ) -> CarListing | None:
        if peer_listings is None:
            peer_listings = (
                db.query(CarListing)
                .filter(
                    CarListing.seller_id == listing.seller_id,
                    CarListing.id != listing.id,
                    CarListing.status.in_(
                        [
                            ListingStatus.pending_review,
                            ListingStatus.published,
                            ListingStatus.draft,
                        ]
                    ),
                )
                .all()
            )

        for peer in peer_listings:
            if peer.id == listing.id:
                continue
            same_vehicle = (
                peer.brand_id == listing.brand_id
                and peer.model_id == listing.model_id
                and peer.year == listing.year
            )
            if same_vehicle:
                price_a, price_b = listing.price, peer.price
                if price_a and price_b:
                    ratio = abs(price_a - price_b) / max(price_a, price_b)
                    if ratio <= 0.05:
                        return peer
                if listing.mileage is not None and listing.mileage == peer.mileage:
                    return peer

            if self._title_similarity(listing.title, peer.title) >= 0.85:
                return peer

        return None

    def evaluate(
        self,
        db: Session,
        listing: CarListing,
        brand_avg: float | None = None,
        duplicate_peer: CarListing | None = None,
    ) -> ListingQualityResult:
        warnings: list[dict] = []
        score = 50
        image_count = len(listing.images or [])

        def warn(warning_type: str, message: str, severity: str = "info") -> None:
            warnings.append(
                {
                    "listing_id": listing.id,
                    "listing_title": listing.title,
                    "warning_type": warning_type,
                    "message": message,
                    "severity": severity,
                }
            )

        if image_count == 0:
            score -= 25
            warn("missing_images", "Tin không có ảnh", "warn")
        elif image_count < 3:
            score -= 10
            warn("few_images", f"Chỉ có {image_count} ảnh — nên có ít nhất 5 ảnh", "warn")
        elif image_count < 5:
            score += 5
            warn("few_images", f"Có {image_count} ảnh — nên bổ sung lên 5+ ảnh", "info")
        else:
            score += 12

        has_interior = self._has_image_category(listing, INTERIOR_KEYWORDS)
        has_exterior = self._has_image_category(listing, EXTERIOR_KEYWORDS)
        if has_interior and has_exterior:
            score += 8
        elif image_count >= 6:
            score += 4
        elif image_count >= 1 and not (has_interior or has_exterior):
            warn(
                "missing_image_categories",
                "Chưa phân loại ảnh nội thất/ngoại thất (gợi ý đặt tên file hoặc thêm ảnh)",
                "info",
            )

        if listing.price and PRICE_MIN_VALID <= listing.price <= PRICE_MAX_VALID:
            score += 8
        else:
            score -= 10
            warn("invalid_price", "Giá ngoài khoảng hợp lý thông thường (10tr–10 tỷ)", "warn")

        if listing.mileage is not None:
            score += 8
        else:
            score -= 8
            warn("missing_mileage", "Chưa nhập số km", "info")

        if listing.year:
            score += 3
        if listing.province:
            score += 3

        desc_len = len((listing.description or "").strip())
        if desc_len >= DESCRIPTION_GOOD_LEN:
            score += 13
        elif desc_len >= DESCRIPTION_MIN_LEN:
            score += 8
        else:
            score -= 12
            warn(
                "short_description",
                f"Mô tả quá ngắn ({desc_len} ký tự) — nên từ {DESCRIPTION_MIN_LEN}+ ký tự",
                "info",
            )

        if listing.registration_status and listing.registration_status != RegistrationStatus.not_registered:
            score += 8
        else:
            score -= 6
            warn("missing_registration", "Chưa cập nhật tình trạng giấy tờ/đăng kiểm", "info")

        if listing.maintenance_history_status == MaintenanceHistoryStatus.available:
            score += 5
        elif listing.maintenance_history_status == MaintenanceHistoryStatus.unknown:
            warn("missing_maintenance", "Chưa khai báo lịch sử bảo dưỡng", "info")

        if listing.inspection_valid_until:
            score += 3

        if brand_avg is None and listing.brand_id:
            brand_avg = self._brand_avg_price(db, listing.brand_id)
        if brand_avg and listing.price:
            if listing.price > brand_avg * 1.5:
                score -= 8
                warn("price_high", "Giá cao hơn ~50% so với trung bình cùng hãng", "warn")
            elif listing.price < brand_avg * 0.5:
                score -= 8
                warn("price_low", "Giá thấp hơn ~50% so với trung bình cùng hãng — kiểm tra spam/giá ảo", "warn")

        duplicate = duplicate_peer or self.find_duplicate_match(db, listing)
        suspected = duplicate is not None
        if suspected:
            score -= 5
            dup_title = duplicate.title if duplicate else ""
            warn(
                "suspected_duplicate",
                f"Có thể trùng với tin khác của seller: «{dup_title}»",
                "warn",
            )

        score = max(0, min(100, score))
        return ListingQualityResult(
            quality_score=score,
            quality_warnings=warnings,
            suspected_duplicate=suspected,
            duplicate_of_id=duplicate.id if duplicate else None,
        )

    def evaluate_batch(self, db: Session, listings: list[CarListing]) -> dict[int, ListingQualityResult]:
        brand_ids = {l.brand_id for l in listings if l.brand_id}
        brand_avgs: dict[int, float] = {}
        for bid in brand_ids:
            avg = self._brand_avg_price(db, bid)
            if avg:
                brand_avgs[bid] = avg

        by_seller: dict[int, list[CarListing]] = {}
        for listing in listings:
            by_seller.setdefault(listing.seller_id, []).append(listing)

        results: dict[int, ListingQualityResult] = {}
        for listing in listings:
            peers = [p for p in by_seller.get(listing.seller_id, []) if p.id != listing.id]
            duplicate = self.find_duplicate_match(db, listing, peers)
            brand_avg = brand_avgs.get(listing.brand_id) if listing.brand_id else None
            results[listing.id] = self.evaluate(db, listing, brand_avg=brand_avg, duplicate_peer=duplicate)
        return results


listing_quality_service = ListingQualityService()
