"""AI-assisted listing description generation and seller quality scoring."""

from __future__ import annotations

import json
import logging
from typing import Any

import httpx
from fastapi import HTTPException, status

from app.config import settings
from app.models.enums import (
    BodyType,
    CarCondition,
    FuelType,
    MaintenanceHistoryStatus,
    RegistrationStatus,
    Transmission,
    TriStateStatus,
)
from app.services.rate_limit_service import ai_rate_limit_key, check_rate_limit

logger = logging.getLogger(__name__)

DESCRIPTION_MIN_LEN = 50

BODY_TYPE_LABELS = {
    BodyType.sedan: "Sedan",
    BodyType.suv: "SUV",
    BodyType.hatchback: "Hatchback",
    BodyType.pickup: "Pickup",
    BodyType.mpv: "MPV",
    BodyType.coupe: "Coupe",
    BodyType.van: "Van",
    BodyType.truck: "Truck",
}

CONDITION_LABELS = {
    CarCondition.new: "Xe mới",
    CarCondition.used: "Xe đã qua sử dụng",
}

TRANSMISSION_LABELS = {
    Transmission.manual: "Số sàn",
    Transmission.automatic: "Tự động",
    Transmission.cvt: "CVT",
    Transmission.dct: "DCT",
}

FUEL_LABELS = {
    FuelType.gasoline: "Xăng",
    FuelType.diesel: "Dầu",
    FuelType.hybrid: "Hybrid",
    FuelType.electric: "Điện",
    FuelType.plugin_hybrid: "Plug-in Hybrid",
}


class ListingAiService:
    def _ensure_ai_configured(self) -> None:
        if not settings.ai_api_key.strip():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={
                    "code": "ai_not_configured",
                    "message": "Chưa cấu hình AI_API_KEY trên server. Liên hệ quản trị viên.",
                },
            )

    def _guard_rate_limit(self, user_id: int, action: str) -> None:
        check_rate_limit(
            ai_rate_limit_key(user_id, action),
            settings.ai_rate_limit_per_hour,
        )

    def _format_vehicle_context(self, data: dict[str, Any]) -> str:
        lines = [
            f"Hãng: {data.get('brand_name') or '—'}",
            f"Dòng xe: {data.get('model_name') or '—'}",
            f"Phiên bản/trim: {data.get('trim') or '—'}",
            f"Năm sản xuất: {data.get('year') or '—'}",
            f"Giá bán: {data.get('price'):,} VND" if data.get("price") else "Giá bán: —",
            f"Số km: {data.get('mileage'):,} km" if data.get("mileage") is not None else "Số km: —",
            f"Tỉnh/thành: {data.get('province') or '—'}",
            f"Nhiên liệu: {FUEL_LABELS.get(data.get('fuel_type'), data.get('fuel_type') or '—')}",
            f"Hộp số: {TRANSMISSION_LABELS.get(data.get('transmission'), data.get('transmission') or '—')}",
            f"Kiểu dáng: {BODY_TYPE_LABELS.get(data.get('body_type'), data.get('body_type') or '—')}",
            f"Tình trạng xe: {CONDITION_LABELS.get(data.get('condition'), data.get('condition') or '—')}",
            f"Màu sắc: {data.get('color') or '—'}",
        ]
        if data.get("seller_highlights"):
            lines.append(f"Điểm nổi bật seller cung cấp: {data['seller_highlights']}")
        if data.get("registration_status"):
            lines.append(f"Giấy tờ/đăng kiểm: {data['registration_status']}")
        if data.get("maintenance_history_status"):
            lines.append(f"Lịch sử bảo dưỡng: {data['maintenance_history_status']}")
        if data.get("accident_history_status") and data["accident_history_status"] != TriStateStatus.unknown:
            lines.append(f"Tai nạn: {data['accident_history_status']}")
        if data.get("flooded_status") and data["flooded_status"] != TriStateStatus.unknown:
            lines.append(f"Ngập nước: {data['flooded_status']}")
        return "\n".join(lines)

    async def generate_description(self, user_id: int, data: dict[str, Any]) -> dict[str, Any]:
        self._ensure_ai_configured()
        self._guard_rate_limit(user_id, "generate")

        system_prompt = """Bạn là copywriter chuyên viết tin đăng bán ô tô tại Việt Nam cho sàn Ôtô Đây Rồi.

QUY TẮC BẮT BUỘC:
- Chỉ dùng thông tin seller đã cung cấp. KHÔNG bịa lịch sử xe, số chủ, bảo hành, tai nạn, ngập nước nếu không có trong input.
- KHÔNG khẳng định "không tai nạn", "không ngập nước", "một chủ", "zin 100%" nếu seller không nói rõ.
- Văn phong chuyên nghiệp, rõ ràng, thuyết phục nhưng không phóng đại, không spam từ khóa.
- Tiêu đề ngắn gọn, có hãng + dòng + năm + điểm nổi bật nếu phù hợp.
- Mô tả 2–4 đoạn, mỗi đoạn 2–4 câu, tiếng Việt tự nhiên.
- Gợi ý bổ sung: liệt kê thông tin seller CHƯA cung cấp mà nên thêm (ảnh, km, giấy tờ...).

Trả về JSON với các key:
- suggested_title (string)
- description (string)
- highlights (array of exactly 5 strings — điểm nổi bật ngắn)
- suggestions (array of strings — gợi ý bổ sung thông tin)"""

        user_prompt = f"""Viết tin đăng cho xe sau:

{self._format_vehicle_context(data)}

Trả về JSON hợp lệ."""

        payload = await self._call_chat_json(system_prompt, user_prompt)
        return {
            "suggested_title": str(payload.get("suggested_title", "")).strip()[:255],
            "description": str(payload.get("description", "")).strip(),
            "highlights": [str(h).strip() for h in (payload.get("highlights") or [])[:5] if str(h).strip()],
            "suggestions": [str(s).strip() for s in (payload.get("suggestions") or []) if str(s).strip()],
        }

    async def _call_chat_json(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        url = f"{settings.ai_base_url.rstrip('/')}/chat/completions"
        body = {
            "model": settings.ai_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "response_format": {"type": "json_object"},
            "temperature": 0.6,
        }
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                res = await client.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {settings.ai_api_key}",
                        "Content-Type": "application/json",
                    },
                    json=body,
                )
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="AI phản hồi quá chậm. Vui lòng thử lại.",
            ) from exc
        except httpx.HTTPError as exc:
            logger.error("AI HTTP error: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Không kết nối được dịch vụ AI. Vui lòng thử lại sau.",
            ) from exc

        if res.status_code == 401:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={"code": "ai_auth_failed", "message": "AI_API_KEY không hợp lệ."},
            )
        if res.status_code >= 400:
            logger.warning("AI API error %s: %s", res.status_code, res.text[:500])
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Dịch vụ AI trả lỗi. Vui lòng thử lại sau.",
            )

        data = res.json()
        content = data["choices"][0]["message"]["content"]
        try:
            return json.loads(content)
        except json.JSONDecodeError as exc:
            logger.error("AI returned invalid JSON: %s", content[:300])
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI trả dữ liệu không hợp lệ. Vui lòng thử lại.",
            ) from exc

    def compute_quality_score(self, user_id: int, data: dict[str, Any]) -> dict[str, Any]:
        self._guard_rate_limit(user_id, "quality")

        checklist: list[dict[str, Any]] = []
        score = 0

        def add_item(
            key: str,
            label: str,
            points: int,
            max_points: int,
            hint: str | None = None,
        ) -> None:
            nonlocal score
            score += points
            checklist.append(
                {
                    "key": key,
                    "label": label,
                    "passed": points >= max_points,
                    "points": points,
                    "max_points": max_points,
                    "hint": hint if points < max_points else None,
                }
            )

        image_count = int(data.get("image_count") or 0)
        if image_count >= 5:
            add_item("has_images", "Có đủ ảnh (5+)", 15, 15)
        elif image_count >= 1:
            add_item(
                "has_images",
                "Có ảnh xe",
                8,
                15,
                f"Đã có {image_count} ảnh — nên thêm lên 5+ ảnh",
            )
        else:
            add_item("has_images", "Có ảnh xe", 0, 15, "Thêm ít nhất 5 ảnh nội thất & ngoại thất")

        price = data.get("price")
        add_item(
            "has_price",
            "Có giá bán",
            10 if price and int(price) > 0 else 0,
            10,
            "Nhập giá bán hợp lệ",
        )

        mileage = data.get("mileage")
        add_item(
            "has_mileage",
            "Có số km",
            10 if mileage is not None and int(mileage) >= 0 else 0,
            10,
            "Nhập số km đã đi",
        )

        add_item(
            "has_year",
            "Có năm sản xuất",
            5 if data.get("year") else 0,
            5,
            "Chọn năm sản xuất",
        )

        add_item(
            "has_province",
            "Có tỉnh/thành",
            5 if (data.get("province") or "").strip() else 0,
            5,
            "Chọn tỉnh/thành",
        )

        desc_len = len((data.get("description") or "").strip())
        if desc_len >= DESCRIPTION_MIN_LEN:
            add_item("has_description", "Mô tả đủ dài (50+ ký tự)", 15, 15)
        else:
            add_item(
                "has_description",
                "Mô tả đủ dài",
                0,
                15,
                f"Mô tả hiện {desc_len} ký tự — nên từ 50+ ký tự" if desc_len else "Viết mô tả hoặc dùng AI hỗ trợ",
            )

        reg = data.get("registration_status")
        has_reg = reg is not None and reg != RegistrationStatus.not_registered
        add_item(
            "has_registration",
            "Có thông tin giấy tờ/đăng kiểm",
            10 if has_reg else 0,
            10,
            "Cập nhật tình trạng đăng kiểm/giấy tờ",
        )

        maint = data.get("maintenance_history_status")
        has_maint = maint is not None and maint != MaintenanceHistoryStatus.unknown
        add_item(
            "has_maintenance",
            "Có thông tin bảo dưỡng",
            10 if has_maint else 0,
            10,
            "Khai báo lịch sử bảo dưỡng",
        )

        condition = data.get("condition")
        accident = data.get("accident_history_status")
        flooded = data.get("flooded_status")
        has_condition_detail = (
            condition is not None
            or (accident is not None and accident != TriStateStatus.unknown)
            or (flooded is not None and flooded != TriStateStatus.unknown)
        )
        add_item(
            "has_condition",
            "Có thông tin tình trạng xe",
            5 if has_condition_detail else 0,
            5,
            "Bổ sung tình trạng, tai nạn, ngập nước nếu biết",
        )

        phone = (data.get("contact_phone") or "").strip()
        add_item(
            "has_phone",
            "Có số điện thoại liên hệ",
            15 if len(phone) >= 9 else 0,
            15,
            "Cập nhật SĐT trong hồ sơ seller",
        )

        score = max(0, min(100, score))
        missing = [c["label"] for c in checklist if not c["passed"]]

        if score >= 80:
            grade = "excellent"
            grade_label = "Rất tốt"
        elif score >= 60:
            grade = "good"
            grade_label = "Khá tốt"
        elif score >= 40:
            grade = "fair"
            grade_label = "Trung bình"
        else:
            grade = "poor"
            grade_label = "Cần cải thiện"

        return {
            "score": score,
            "grade": grade,
            "grade_label": grade_label,
            "checklist": checklist,
            "missing_summary": missing,
        }


listing_ai_service = ListingAiService()
