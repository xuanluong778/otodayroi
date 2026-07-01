"""AI + rule-based car advisor for buyers."""

from __future__ import annotations

import json
import logging
import re
from dataclasses import dataclass, field
from typing import Any

import httpx
from sqlalchemy.orm import Session

from app.config import settings
from app.models import CarListing
from app.models.enums import BodyType, FuelType, ListingSort
from app.schemas import ListingSearchParams
from app.services.listing_service import listing_service
from app.services.rate_limit_service import check_rate_limit

logger = logging.getLogger(__name__)

VIETNAM_PROVINCES = [
    "Hà Nội",
    "TP. Hồ Chí Minh",
    "Đà Nẵng",
    "Hải Phòng",
    "Cần Thơ",
    "Bình Dương",
    "Đồng Nai",
    "Khánh Hòa",
    "Lâm Đồng",
    "Quảng Ninh",
]

DISCLAIMER = (
    "Gợi ý dựa trên tin đăng hiện có trên Ôtô Đây Rồi — không phải tư vấn tài chính hay cam kết mua bán. "
    "Vui lòng kiểm tra xe, giấy tờ và đàm phán trực tiếp với người bán trước khi giao dịch."
)


@dataclass
class AdvisorFilters:
    price_min: int | None = None
    price_max: int | None = None
    province: str | None = None
    seats_min: int | None = None
    body_type: BodyType | None = None
    fuel_type: FuelType | None = None
    year_min: int | None = None
    year_max: int | None = None
    verified_only: bool = False
    q: str | None = None
    usage_need: str | None = None
    labels: list[str] = field(default_factory=list)

    def to_search_params(self, limit: int = 8) -> ListingSearchParams:
        return ListingSearchParams(
            q=self.q,
            price_min=self.price_min,
            price_max=self.price_max,
            province=self.province,
            seats_min=self.seats_min,
            body_type=self.body_type,
            fuel_type=self.fuel_type,
            year_min=self.year_min,
            year_max=self.year_max,
            verified_only=self.verified_only,
            sort=ListingSort.promotion,
            page=1,
            limit=limit,
        )

    def to_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {}
        if self.price_min is not None:
            out["price_min"] = self.price_min
        if self.price_max is not None:
            out["price_max"] = self.price_max
        if self.province:
            out["province"] = self.province
        if self.seats_min is not None:
            out["seats_min"] = self.seats_min
        if self.body_type:
            out["body_type"] = self.body_type.value
        if self.fuel_type:
            out["fuel_type"] = self.fuel_type.value
        if self.year_min is not None:
            out["year_min"] = self.year_min
        if self.year_max is not None:
            out["year_max"] = self.year_max
        if self.verified_only:
            out["verified_only"] = True
        if self.usage_need:
            out["usage_need"] = self.usage_need
        if self.q:
            out["q"] = self.q
        return out


def _parse_vnd_amount(text: str) -> int | None:
    """Parse '700 triệu', '1.2 tỷ', '500000000'."""
    t = text.lower().replace(",", ".").strip()
    m = re.search(r"([\d.]+)\s*tỷ", t)
    if m:
        return int(float(m.group(1)) * 1_000_000_000)
    m = re.search(r"([\d.]+)\s*triệu", t)
    if m:
        return int(float(m.group(1)) * 1_000_000)
    m = re.search(r"([\d]{8,12})", t)
    if m:
        return int(m.group(1))
    return None


class CarAdvisorService:
    def _guard_rate_limit(self, client_key: str) -> None:
        check_rate_limit(f"ai:rate:car-advisor:{client_key}", settings.ai_rate_limit_per_hour)

    def parse_needs(
        self,
        message: str,
        *,
        budget_min: int | None = None,
        budget_max: int | None = None,
        province: str | None = None,
        seats: int | None = None,
        body_type: BodyType | None = None,
        fuel_type: FuelType | None = None,
        usage_need: str | None = None,
    ) -> AdvisorFilters:
        text = (message or "").strip().lower()
        combined = f"{text} {(usage_need or '').lower()}".strip()
        f = AdvisorFilters(
            price_min=budget_min,
            price_max=budget_max,
            province=province,
            seats_min=seats,
            body_type=body_type,
            fuel_type=fuel_type,
            usage_need=usage_need or None,
        )

        for p in VIETNAM_PROVINCES:
            pl = p.lower()
            if pl in combined or pl.replace("tp. ", "tp ") in combined:
                if not f.province:
                    f.province = p
                    f.labels.append(f"Khu vực: {p}")
                break
        if "hà nội" in combined or "ha noi" in combined:
            f.province = f.province or "Hà Nội"
        if "sài gòn" in combined or "saigon" in combined or "hcm" in combined:
            f.province = f.province or "TP. Hồ Chí Minh"

        seats_m = re.search(r"(\d+)\s*ch[ỗo]", combined)
        if seats_m:
            f.seats_min = int(seats_m.group(1))
            f.labels.append(f"Từ {f.seats_min} chỗ")

        year_m = re.search(r"(?:từ|đời|năm|sản xuất)\s*(20\d{2})", combined)
        if year_m:
            f.year_min = int(year_m.group(1))
            f.labels.append(f"Từ năm {f.year_min}")
        year_only = re.search(r"\b(20\d{2})\b", combined)
        if year_only and not f.year_min:
            f.year_min = int(year_only.group(1))
            f.labels.append(f"Từ năm {f.year_min}")

        if re.search(r"dưới|tối đa|ngân sách|budget|<=", combined):
            for chunk in re.split(r"[,.\n]", combined):
                if any(k in chunk for k in ("dưới", "tối đa", "ngân sách", "triệu", "tỷ")):
                    amt = _parse_vnd_amount(chunk)
                    if amt and not f.price_max:
                        f.price_max = amt
                        f.labels.append(f"Ngân sách tối đa ~{amt // 1_000_000} triệu")
                        break
        if not f.price_max:
            amt = _parse_vnd_amount(combined)
            if amt and ("triệu" in combined or "tỷ" in combined):
                if "trên" in combined or "từ" in combined:
                    f.price_min = f.price_min or amt
                else:
                    f.price_max = f.price_max or amt
                    f.labels.append(f"Ngân sách ~{amt // 1_000_000} triệu")

        if any(k in combined for k in ("gầm cao", "suv", "crossover", "địa hình")):
            f.body_type = f.body_type or BodyType.suv
            f.labels.append("Kiểu SUV/gầm cao")
        elif any(k in combined for k in ("mpv", "đa dụng")):
            f.body_type = f.body_type or BodyType.mpv
            f.labels.append("Xe đa dụng/MPV")
        elif any(k in combined for k in ("sedan", "hạng d")):
            f.body_type = f.body_type or BodyType.sedan
            f.labels.append("Sedan")
        elif any(k in combined for k in ("hatchback", "đi phố", "gọn")):
            f.body_type = f.body_type or BodyType.hatchback
            f.labels.append("Hatchback — gọn đi phố")

        if any(k in combined for k in ("tiết kiệm xăng", "ít xăng", "hybrid", "xăng nhẹ")):
            f.fuel_type = f.fuel_type or FuelType.hybrid
            f.labels.append("Ưu tiên tiết kiệm nhiên liệu")
        elif any(k in combined for k in ("điện", "ev", "vinfast vf")):
            f.fuel_type = f.fuel_type or FuelType.electric
            f.labels.append("Xe điện")
        elif "dầu" in combined or "diesel" in combined:
            f.fuel_type = f.fuel_type or FuelType.diesel

        if any(k in combined for k in ("gia đình", "family", "con nhỏ")):
            f.seats_min = f.seats_min or 5
            f.usage_need = f.usage_need or "gia đình"
            f.labels.append("Nhu cầu gia đình")
        if any(k in combined for k in ("đi phố", "nội đô", "thành phố")):
            f.usage_need = f.usage_need or "đi phố"
            if not f.body_type:
                f.body_type = BodyType.hatchback
        if any(k in combined for k in ("ít hỏng", "bền", "đáng tin", "zin", "không tai nạn", "không ngập")):
            f.verified_only = True
            f.usage_need = f.usage_need or "tin cậy"
            f.labels.append("Ưu tiên xe khai báo rõ lịch sử")

        if f.price_min and not any("tối thiểu" in l for l in f.labels):
            f.labels.append(f"Giá từ ~{f.price_min // 1_000_000} triệu")
        if f.seats_min and not any("chỗ" in l for l in f.labels):
            f.labels.append(f"Từ {f.seats_min} chỗ")

        if not f.labels and text:
            f.q = message.strip()[:120]

        return f

    def _reason_for_listing(self, listing: CarListing, filters: AdvisorFilters) -> str:
        parts: list[str] = []
        if filters.price_max and listing.price <= filters.price_max:
            parts.append("nằm trong ngân sách")
        if filters.seats_min and listing.seats and listing.seats >= filters.seats_min:
            parts.append(f"{listing.seats} chỗ")
        elif filters.seats_min and filters.seats_min >= 7:
            parts.append("dòng xe phù hợp gia đình")
        if filters.province and listing.province == filters.province:
            parts.append(f"đăng tại {listing.province}")
        if filters.year_min and listing.year >= filters.year_min:
            parts.append(f"đời {listing.year}")
        if filters.body_type and listing.body_type == filters.body_type:
            parts.append(f"kiểu {filters.body_type.value}")
        if filters.fuel_type and listing.fuel_type == filters.fuel_type:
            parts.append("đúng loại nhiên liệu mong muốn")
        if listing.mileage is not None and listing.mileage < 80_000:
            parts.append(f"odo {listing.mileage:,} km".replace(",", "."))
        if not parts:
            parts.append("phù hợp tiêu chí tìm kiếm của bạn")
        return "Phù hợp vì " + ", ".join(parts) + "."

    def _rule_summary(self, filters: AdvisorFilters, count: int) -> str:
        if count == 0:
            return (
                "Hiện chưa có tin published khớp hoàn toàn yêu cầu. "
                "Bạn có thể nới ngân sách, đổi khu vực hoặc thử gợi ý nhanh bên dưới."
            )
        criteria = ", ".join(filters.labels) if filters.labels else "nhu cầu bạn mô tả"
        return (
            f"Dựa trên {criteria}, tìm thấy {count} tin đang rao bán trên Ôtô Đây Rồi. "
            f"Dưới đây là các lựa chọn đáng xem — hãy liên hệ seller để xem xe và kiểm tra thực tế."
        )

    def _expand_suggestions(self, filters: AdvisorFilters, total: int) -> list[str]:
        if total >= 3:
            return []
        tips: list[str] = []
        if filters.price_max:
            tips.append(f"Thử tăng ngân sách lên ~{int(filters.price_max * 1.15) // 1_000_000} triệu")
        if filters.province:
            tips.append("Mở rộng sang tỉnh lân cận hoặc bỏ lọc khu vực")
        if filters.body_type:
            tips.append("Thử kiểu xe SUV hoặc MPV nếu cần không gian hơn")
        if filters.verified_only:
            tips.append("Bỏ lọc lịch sử xe để xem thêm lựa chọn")
        if not tips:
            tips.append("Vào trang tìm xe để lọc thủ công theo hãng, giá và năm sản xuất")
        return tips[:4]

    async def _ai_enhance(
        self,
        message: str,
        filters: AdvisorFilters,
        listings: list[CarListing],
    ) -> tuple[str, dict[int, str]] | None:
        if not settings.ai_api_key.strip() or not listings:
            return None
        cars_brief = [
            {
                "id": l.id,
                "title": l.title,
                "price": l.price,
                "year": l.year,
                "province": l.province,
                "seats": l.seats,
                "mileage": l.mileage,
                "fuel": l.fuel_type.value if l.fuel_type else None,
                "body": l.body_type.value if l.body_type else None,
            }
            for l in listings[:6]
        ]
        system = """Bạn là cố vấn chọn xe ô tô cũ/mới tại Việt Nam cho sàn Ôtô Đây Rồi.
QUY TẮC:
- Chỉ nhận xét dựa trên danh sách xe được cung cấp — KHÔNG bịa xe.
- KHÔNG cam kết chắc chắn nên mua, KHÔNG tư vấn vay/tài chính.
- Khuyên buyer kiểm tra xe và giấy tờ trước khi giao dịch.
- Trả JSON: {"summary": "...", "reasons": {"<listing_id>": "lý do ngắn 1 câu"}}"""
        user = json.dumps(
            {"buyer_message": message, "filters": filters.to_dict(), "listings": cars_brief},
            ensure_ascii=False,
        )
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                res = await client.post(
                    f"{settings.ai_base_url.rstrip('/')}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.ai_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": settings.ai_model,
                        "messages": [
                            {"role": "system", "content": system},
                            {"role": "user", "content": user},
                        ],
                        "response_format": {"type": "json_object"},
                        "temperature": 0.5,
                    },
                )
            if res.status_code >= 400:
                return None
            content = res.json()["choices"][0]["message"]["content"]
            data = json.loads(content)
            summary = str(data.get("summary", "")).strip()
            raw_reasons = data.get("reasons") or {}
            reasons = {int(k): str(v) for k, v in raw_reasons.items()}
            return summary, reasons
        except Exception as exc:
            logger.warning("Car advisor AI enhance failed: %s", exc)
            return None

    def _search_with_relax(
        self, db: Session, filters: AdvisorFilters, limit: int = 8
    ) -> tuple[list[CarListing], int, AdvisorFilters]:
        listings, total, _ = listing_service.search_published(db, filters.to_search_params(limit))
        if len(listings) >= 3:
            return listings, total, filters

        def clone(
            src: AdvisorFilters,
            *,
            extra_labels: list[str],
            **changes: object,
        ) -> AdvisorFilters:
            data = {
                "price_min": src.price_min,
                "price_max": src.price_max,
                "province": src.province,
                "seats_min": src.seats_min,
                "body_type": src.body_type,
                "fuel_type": src.fuel_type,
                "year_min": src.year_min,
                "year_max": src.year_max,
                "verified_only": src.verified_only,
                "usage_need": src.usage_need,
                "labels": [*src.labels, *extra_labels],
            }
            data.update(changes)
            return AdvisorFilters(**data)

        attempts: list[AdvisorFilters] = [filters]
        current = filters

        if current.body_type:
            current = clone(current, extra_labels=["Đã nới kiểu thân xe"], body_type=None)
            attempts.append(current)
        if current.fuel_type:
            current = clone(current, extra_labels=["Đã nới loại nhiên liệu"], fuel_type=None)
            attempts.append(current)
        if filters.price_max:
            current = clone(
                current,
                extra_labels=["Đã nới ngân sách ~25%"],
                price_max=int(filters.price_max * 1.25),
                verified_only=False,
            )
            attempts.append(current)
        if filters.province:
            current = clone(current, extra_labels=["Đã mở rộng khu vực"], province=None)
            attempts.append(current)
        if filters.seats_min and filters.seats_min >= 6:
            current = clone(
                current,
                extra_labels=["Chưa đủ xe 7 chỗ — gợi ý xe 5 chỗ"],
                seats_min=5,
            )
            attempts.append(current)
        if filters.seats_min:
            current = clone(current, extra_labels=["Đã bỏ lọc số chỗ"], seats_min=None)
            attempts.append(current)

        best_listings, best_total, best_filters = listings, total, filters
        for candidate in attempts[1:]:
            found, found_total, _ = listing_service.search_published(
                db, candidate.to_search_params(limit)
            )
            if len(found) > len(best_listings):
                best_listings, best_total, best_filters = found, found_total, candidate
            if len(best_listings) >= 3:
                break

        return best_listings, best_total, best_filters

    async def advise(
        self,
        db: Session,
        *,
        message: str,
        budget_min: int | None = None,
        budget_max: int | None = None,
        province: str | None = None,
        seats: int | None = None,
        body_type: BodyType | None = None,
        fuel_type: FuelType | None = None,
        usage_need: str | None = None,
        client_key: str = "anon",
    ) -> dict[str, Any]:
        self._guard_rate_limit(client_key)

        filters = self.parse_needs(
            message,
            budget_min=budget_min,
            budget_max=budget_max,
            province=province,
            seats=seats,
            body_type=body_type,
            fuel_type=fuel_type,
            usage_need=usage_need,
        )
        listings, total, filters = self._search_with_relax(db, filters, limit=8)

        reasons: dict[int, str] = {}
        for listing in listings:
            reasons[listing.id] = self._reason_for_listing(listing, filters)

        summary = self._rule_summary(filters, len(listings))
        ai_result = await self._ai_enhance(message, filters, listings)
        if ai_result:
            ai_summary, ai_reasons = ai_result
            if ai_summary:
                summary = ai_summary
            for lid, reason in ai_reasons.items():
                if lid in reasons and reason:
                    reasons[lid] = reason

        return {
            "summary": summary,
            "disclaimer": DISCLAIMER,
            "filters_understood": filters.to_dict(),
            "filter_labels": list(dict.fromkeys(filters.labels)),
            "total_matched": total,
            "listings": listings,
            "reasons": reasons,
            "expand_suggestions": self._expand_suggestions(filters, len(listings)),
            "used_ai": ai_result is not None,
        }


car_advisor_service = CarAdvisorService()
