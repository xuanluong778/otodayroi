"""SEO landing page slug parsing and content generation."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models import CarBrand, CarListing, CarModel
from app.models.enums import BodyType, CarCondition, FuelType, ListingSort, ListingStatus
from app.schemas import ListingSearchParams
from app.services.listing_service import listing_service

MIN_INDEX_LISTINGS = 3
LISTING_PAGE_LIMIT = 24
SITE_BASE_URL = "https://otodayroi.com"  # overridden via settings when available


PROVINCE_SLUGS: dict[str, str] = {
    "ha-noi": "Hà Nội",
    "tp-ho-chi-minh": "TP. Hồ Chí Minh",
    "hcm": "TP. Hồ Chí Minh",
    "da-nang": "Đà Nẵng",
    "hai-phong": "Hải Phòng",
    "can-tho": "Cần Thơ",
    "binh-duong": "Bình Dương",
    "dong-nai": "Đồng Nai",
    "khanh-hoa": "Khánh Hòa",
    "lam-dong": "Lâm Đồng",
    "quang-ninh": "Quảng Ninh",
    "ba-ria-vung-tau": "Bà Rịa - Vũng Tàu",
    "bac-ninh": "Bắc Ninh",
    "thanh-hoa": "Thanh Hóa",
    "nghe-an": "Nghệ An",
    "hue": "Huế",
}

PROVINCE_TO_SLUG = {v: k for k, v in PROVINCE_SLUGS.items() if "-" in k or k == "hue" or k == "hcm"}
PROVINCE_TO_SLUG.setdefault("TP. Hồ Chí Minh", "tp-ho-chi-minh")

PRICE_SLUGS: dict[str, tuple[int | None, int | None, str]] = {
    "duoi-300-trieu": (None, 299_999_999, "dưới 300 triệu"),
    "300-500-trieu": (300_000_000, 500_000_000, "300 – 500 triệu"),
    "duoi-500-trieu": (None, 499_999_999, "dưới 500 triệu"),
    "500-700-trieu": (500_000_000, 700_000_000, "500 – 700 triệu"),
    "700-1-ty": (700_000_000, 999_999_999, "700 triệu – 1 tỷ"),
    "tren-1-ty": (1_000_000_000, None, "trên 1 tỷ"),
}

BODY_SLUGS: dict[str, dict[str, Any]] = {
    "xe-7-cho": {"seats_min": 7, "condition": CarCondition.used, "label": "xe 7 chỗ cũ"},
    "suv-cu": {"body_type": BodyType.suv, "condition": CarCondition.used, "label": "SUV cũ"},
    "xe-suv-cu": {"body_type": BodyType.suv, "condition": CarCondition.used, "label": "xe SUV cũ"},
    "xe-sedan-cu": {"body_type": BodyType.sedan, "condition": CarCondition.used, "label": "xe sedan cũ"},
    "xe-hatchback-cu": {"body_type": BodyType.hatchback, "condition": CarCondition.used, "label": "xe hatchback cũ"},
    "xe-mpv-cu": {"body_type": BodyType.mpv, "condition": CarCondition.used, "label": "xe MPV cũ"},
    "xe-pickup-cu": {"body_type": BodyType.pickup, "condition": CarCondition.used, "label": "xe pickup cũ"},
}

FUEL_SLUGS: dict[str, dict[str, Any]] = {
    "xe-dien-cu": {"fuel_type": FuelType.electric, "condition": CarCondition.used, "label": "xe điện cũ"},
    "xe-hybrid-cu": {"fuel_type": FuelType.hybrid, "condition": CarCondition.used, "label": "xe hybrid cũ"},
    "xe-plugin-hybrid-cu": {
        "fuel_type": FuelType.plugin_hybrid,
        "condition": CarCondition.used,
        "label": "xe plug-in hybrid cũ",
    },
}


@dataclass
class ParsedSeoLanding:
    page_type: str
    slug: str
    filters: dict[str, Any]
    search_params: ListingSearchParams
    label_parts: list[str] = field(default_factory=list)
    brand: CarBrand | None = None
    model: CarModel | None = None
    province: str | None = None
    price_label: str | None = None


class SeoLandingService:
    def _site_base(self) -> str:
        try:
            from app.config import settings

            return getattr(settings, "site_base_url", SITE_BASE_URL) or SITE_BASE_URL
        except Exception:
            return SITE_BASE_URL

    def _canonical(self, slug: str) -> str:
        return f"{self._site_base().rstrip('/')}/mua-ban-oto/{slug}"

    def _load_brands(self, db: Session) -> list[CarBrand]:
        return (
            db.query(CarBrand)
            .filter(CarBrand.is_active.is_(True))
            .options(joinedload(CarBrand.models))
            .order_by(CarBrand.name)
            .all()
        )

    def _match_province_suffix(self, slug: str) -> tuple[str | None, str | None]:
        for prov_slug in sorted(PROVINCE_SLUGS.keys(), key=len, reverse=True):
            if slug == prov_slug:
                return None, PROVINCE_SLUGS[prov_slug]
            suffix = f"-{prov_slug}"
            if slug.endswith(suffix) and len(slug) > len(suffix):
                return slug[: -len(suffix)], PROVINCE_SLUGS[prov_slug]
        return None, None

    def _match_brand_model(self, db: Session, slug: str) -> tuple[CarBrand | None, CarModel | None]:
        brands = self._load_brands(db)
        for brand in sorted(brands, key=lambda b: len(b.slug), reverse=True):
            prefix = f"{brand.slug}-"
            if slug == brand.slug:
                return brand, None
            if not slug.startswith(prefix):
                continue
            model_slug = slug[len(prefix) :]
            model = next((m for m in brand.models if m.is_active and m.slug == model_slug), None)
            if model:
                return brand, model
        return None, None

    def parse_slug(self, db: Session, slug: str) -> ParsedSeoLanding | None:
        slug = slug.strip().lower()
        if not slug or len(slug) > 120:
            return None

        if slug in PRICE_SLUGS:
            pmin, pmax, plabel = PRICE_SLUGS[slug]
            params = ListingSearchParams(
                price_min=pmin,
                price_max=pmax,
                condition=CarCondition.used,
                page=1,
                limit=LISTING_PAGE_LIMIT,
            )
            return ParsedSeoLanding(
                page_type="price_range",
                slug=slug,
                filters={"price_min": pmin, "price_max": pmax, "condition": "used"},
                search_params=params,
                label_parts=[f"ô tô cũ giá {plabel}"],
                price_label=plabel,
            )

        if slug in BODY_SLUGS:
            cfg = BODY_SLUGS[slug]
            params = ListingSearchParams(page=1, limit=LISTING_PAGE_LIMIT)
            filters: dict[str, Any] = {}
            if cfg.get("body_type"):
                params.body_type = cfg["body_type"]
                filters["body_type"] = cfg["body_type"].value
            if cfg.get("seats_min"):
                params.seats_min = cfg["seats_min"]
                filters["seats_min"] = cfg["seats_min"]
            if cfg.get("condition"):
                params.condition = cfg["condition"]
                filters["condition"] = cfg["condition"].value
            return ParsedSeoLanding(
                page_type="body_type",
                slug=slug,
                filters=filters,
                search_params=params,
                label_parts=[cfg["label"]],
            )

        if slug in FUEL_SLUGS:
            cfg = FUEL_SLUGS[slug]
            params = ListingSearchParams(
                fuel_type=cfg["fuel_type"],
                condition=cfg.get("condition"),
                page=1,
                limit=LISTING_PAGE_LIMIT,
            )
            return ParsedSeoLanding(
                page_type="fuel_type",
                slug=slug,
                filters={"fuel_type": cfg["fuel_type"].value, "condition": "used"},
                search_params=params,
                label_parts=[cfg["label"]],
            )

        prefix, province = self._match_province_suffix(slug)
        if province and prefix is None:
            params = ListingSearchParams(province=province, page=1, limit=LISTING_PAGE_LIMIT)
            return ParsedSeoLanding(
                page_type="province",
                slug=slug,
                filters={"province": province},
                search_params=params,
                label_parts=[f"mua bán ô tô {province}"],
                province=province,
            )

        if province and prefix:
            brand, model = self._match_brand_model(db, prefix)
            if brand:
                params = ListingSearchParams(
                    brand_id=brand.id,
                    model_id=model.id if model else None,
                    province=province,
                    page=1,
                    limit=LISTING_PAGE_LIMIT,
                )
                parts = [f"mua bán {brand.name}"]
                if model:
                    parts = [f"mua bán {brand.name} {model.name} cũ tại {province}"]
                else:
                    parts = [f"mua bán ô tô {brand.name} tại {province}"]
                return ParsedSeoLanding(
                    page_type="brand_province" if not model else "brand_model_province",
                    slug=slug,
                    filters={
                        "brand_id": brand.id,
                        "brand_slug": brand.slug,
                        "model_id": model.id if model else None,
                        "model_slug": model.slug if model else None,
                        "province": province,
                    },
                    search_params=params,
                    label_parts=parts,
                    brand=brand,
                    model=model,
                    province=province,
                )

        brand, model = self._match_brand_model(db, slug)
        if brand:
            params = ListingSearchParams(
                brand_id=brand.id,
                model_id=model.id if model else None,
                page=1,
                limit=LISTING_PAGE_LIMIT,
            )
            if model:
                label = f"mua bán {brand.name} {model.name} cũ"
                page_type = "brand_model"
            else:
                label = f"mua bán ô tô {brand.name}"
                page_type = "brand"
            return ParsedSeoLanding(
                page_type=page_type,
                slug=slug,
                filters={
                    "brand_id": brand.id,
                    "brand_slug": brand.slug,
                    "model_id": model.id if model else None,
                    "model_slug": model.slug if model else None,
                },
                search_params=params,
                label_parts=[label],
                brand=brand,
                model=model,
            )

        return None

    def _build_copy(self, parsed: ParsedSeoLanding, total: int) -> dict[str, str]:
        topic = parsed.label_parts[0] if parsed.label_parts else "mua bán ô tô"
        topic_cap = topic[0].upper() + topic[1:] if topic else "Mua bán ô tô"

        h1 = f"{topic_cap} — {total:,} tin đăng".replace(",", ".")
        meta_title = f"{topic_cap} | Giá tốt, tin xác thực | Ôtô Đây Rồi"
        meta_description = (
            f"Tìm {topic} với {total} tin đăng được kiểm duyệt. "
            f"So sánh giá, xem ảnh thật, gọi/Zalo người bán ngay trên Ôtô Đây Rồi."
        )
        intro = (
            f"Danh sách {topic} mới nhất trên Ôtô Đây Rồi — nền tảng mua bán ô tô minh bạch. "
            f"Hiện có {total} tin phù hợp. Lọc thêm theo giá, năm sản xuất hoặc tỉnh thành bên dưới."
        )
        return {
            "title": topic_cap,
            "h1": h1,
            "meta_title": meta_title[:60] if len(meta_title) > 60 else meta_title,
            "meta_description": meta_description[:160],
            "intro_text": intro,
        }

    def _breadcrumb(self, parsed: ParsedSeoLanding) -> list[dict[str, str]]:
        items = [
            {"name": "Trang chủ", "path": "/"},
            {"name": "Mua bán ô tô", "path": "/cars"},
        ]
        if parsed.page_type == "price_range":
            items.append({"name": f"Giá {parsed.price_label}", "path": f"/mua-ban-oto/{parsed.slug}"})
        elif parsed.page_type == "province":
            items.append({"name": parsed.province or "", "path": f"/mua-ban-oto/{parsed.slug}"})
        elif parsed.brand:
            items.append(
                {"name": parsed.brand.name, "path": f"/mua-ban-oto/{parsed.brand.slug}"}
            )
            if parsed.model:
                items.append(
                    {
                        "name": parsed.model.name,
                        "path": f"/mua-ban-oto/{parsed.brand.slug}-{parsed.model.slug}",
                    }
                )
            if parsed.province:
                prov_slug = PROVINCE_TO_SLUG.get(parsed.province, "")
                if prov_slug:
                    items.append({"name": parsed.province, "path": f"/mua-ban-oto/{prov_slug}"})
                items.append({"name": f"{parsed.brand.name} tại {parsed.province}", "path": f"/mua-ban-oto/{parsed.slug}"})
        elif parsed.page_type in ("body_type", "fuel_type"):
            items.append({"name": parsed.label_parts[0].title(), "path": f"/mua-ban-oto/{parsed.slug}"})
        return items

    def _faq(self, parsed: ParsedSeoLanding, total: int) -> list[dict[str, str]]:
        topic = parsed.label_parts[0] if parsed.label_parts else "mua bán ô tô"
        faqs = [
            {
                "question": f"Có bao nhiêu tin {topic} trên Ôtô Đây Rồi?",
                "answer": f"Hiện có {total} tin đăng phù hợp, được cập nhật liên tục từ người bán và salon.",
            },
            {
                "question": "Tin đăng có được kiểm duyệt không?",
                "answer": "Tất cả tin đều qua bước kiểm duyệt trước khi hiển thị công khai.",
            },
        ]
        if parsed.province:
            faqs.append(
                {
                    "question": f"Mua xe tại {parsed.province} cần lưu ý gì?",
                    "answer": "Nên xem xe trực tiếp, kiểm tra giấy tờ và đăng kiểm trước khi cọc.",
                }
            )
        return faqs

    def _top_models_for_brand(self, db: Session, brand_id: int, limit: int = 6) -> list[CarModel]:
        rows = (
            db.query(CarModel, func.count(CarListing.id).label("cnt"))
            .join(CarListing, CarListing.model_id == CarModel.id)
            .filter(
                CarModel.brand_id == brand_id,
                CarModel.is_active.is_(True),
                CarListing.status == ListingStatus.published,
            )
            .group_by(CarModel.id)
            .order_by(func.count(CarListing.id).desc())
            .limit(limit)
            .all()
        )
        return [r[0] for r in rows if r[1] > 0]

    def _top_brands(self, db: Session, province: str | None = None, limit: int = 8) -> list[tuple[CarBrand, int]]:
        query = (
            db.query(CarBrand, func.count(CarListing.id).label("cnt"))
            .join(CarListing, CarListing.brand_id == CarBrand.id)
            .filter(CarBrand.is_active.is_(True), CarListing.status == ListingStatus.published)
        )
        if province:
            query = query.filter(CarListing.province == province)
        rows = query.group_by(CarBrand.id).order_by(func.count(CarListing.id).desc()).limit(limit).all()
        return [(r[0], r[1]) for r in rows if r[1] >= MIN_INDEX_LISTINGS]

    def _related_links(self, db: Session, parsed: ParsedSeoLanding) -> list[dict[str, str]]:
        links: list[dict[str, str]] = []
        seen: set[str] = set()

        def add(label: str, path: str) -> None:
            if path in seen:
                return
            seen.add(path)
            links.append({"label": label, "href": path})

        if parsed.brand:
            for model in self._top_models_for_brand(db, parsed.brand.id):
                add(
                    f"{parsed.brand.name} {model.name}",
                    f"/mua-ban-oto/{parsed.brand.slug}-{model.slug}",
                )
            for prov_slug, prov_name in list(PROVINCE_SLUGS.items())[:8]:
                if parsed.model:
                    add(
                        f"{parsed.brand.name} {parsed.model.name} {prov_name}",
                        f"/mua-ban-oto/{parsed.brand.slug}-{parsed.model.slug}-{prov_slug}",
                    )
                else:
                    add(
                        f"{parsed.brand.name} {prov_name}",
                        f"/mua-ban-oto/{parsed.brand.slug}-{prov_slug}",
                    )
        elif parsed.province:
            for brand, _ in self._top_brands(db, parsed.province):
                add(f"Ô tô {brand.name} {parsed.province}", f"/mua-ban-oto/{brand.slug}-{PROVINCE_TO_SLUG.get(parsed.province, '')}")
                if PROVINCE_TO_SLUG.get(parsed.province):
                    add(f"{brand.name} tại {parsed.province}", f"/mua-ban-oto/{brand.slug}-{PROVINCE_TO_SLUG[parsed.province]}")

        for price_slug, (_, _, plabel) in PRICE_SLUGS.items():
            add(f"Ô tô cũ giá {plabel}", f"/mua-ban-oto/{price_slug}")

        for body_slug, cfg in BODY_SLUGS.items():
            add(cfg["label"].title(), f"/mua-ban-oto/{body_slug}")

        return links[:16]

    def get_landing(self, db: Session, slug: str) -> dict | None:
        parsed = self.parse_slug(db, slug)
        if not parsed:
            return None

        listings, total, _ = listing_service.search_published(db, parsed.search_params)
        if total == 0:
            return None

        copy = self._build_copy(parsed, total)
        should_index = total >= MIN_INDEX_LISTINGS

        return {
            "page_type": parsed.page_type,
            "slug": parsed.slug,
            "filters": parsed.filters,
            "title": copy["title"],
            "h1": copy["h1"],
            "meta_title": copy["meta_title"],
            "meta_description": copy["meta_description"],
            "intro_text": copy["intro_text"],
            "listings": listings,
            "total": total,
            "related_links": self._related_links(db, parsed),
            "breadcrumb": self._breadcrumb(parsed),
            "canonical_url": self._canonical(slug),
            "should_index": should_index,
            "faq": self._faq(parsed, total),
        }


seo_landing_service = SeoLandingService()
