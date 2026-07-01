"""Sitemap URL generation for technical SEO."""

from __future__ import annotations

import math
from datetime import datetime, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models import CarBrand, CarListing, Salon
from app.models.enums import ListingStatus
from app.services.cache_service import cache_service
from app.services.listing_service import listing_service
from app.services.seo_landing_service import (
    BODY_SLUGS,
    FUEL_SLUGS,
    MIN_INDEX_LISTINGS,
    PRICE_SLUGS,
    PROVINCE_SLUGS,
    seo_landing_service,
)

SITEMAP_LISTINGS_PER_PAGE = 5000
CACHE_TTL_SEO_SLUGS = 3600


class SeoSitemapService:
    def _site_base(self) -> str:
        try:
            from app.config import settings

            return (settings.site_base_url or "").rstrip("/")
        except Exception:
            return ""

    def _iso(self, dt: datetime | None) -> str | None:
        if not dt:
            return None
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%d")

    def get_static_urls(self) -> list[dict]:
        now = self._iso(datetime.now(timezone.utc))
        return [
            {"path": "/", "priority": "1.0", "changefreq": "daily", "lastmod": now},
            {"path": "/cars", "priority": "0.9", "changefreq": "daily", "lastmod": now},
        ]

    def count_published_listings(self, db: Session) -> int:
        return (
            db.query(func.count(CarListing.id))
            .filter(CarListing.status == ListingStatus.published)
            .scalar()
            or 0
        )

    def listing_sitemap_pages(self, db: Session) -> int:
        total = self.count_published_listings(db)
        return max(1, math.ceil(total / SITEMAP_LISTINGS_PER_PAGE))

    def get_listing_urls(self, db: Session, page: int = 1) -> tuple[list[dict], int]:
        if page < 1:
            page = 1
        offset = (page - 1) * SITEMAP_LISTINGS_PER_PAGE
        rows = (
            db.query(CarListing.slug, CarListing.updated_at)
            .filter(CarListing.status == ListingStatus.published)
            .order_by(CarListing.updated_at.desc())
            .offset(offset)
            .limit(SITEMAP_LISTINGS_PER_PAGE)
            .all()
        )
        urls = [
            {
                "path": f"/cars/{slug}",
                "lastmod": self._iso(updated_at),
                "changefreq": "weekly",
                "priority": "0.8",
            }
            for slug, updated_at in rows
        ]
        total_pages = self.listing_sitemap_pages(db)
        return urls, total_pages

    def _landing_candidates(self, db: Session) -> list[str]:
        candidates: set[str] = set()
        candidates.update(PRICE_SLUGS.keys())
        candidates.update(BODY_SLUGS.keys())
        candidates.update(FUEL_SLUGS.keys())
        candidates.update(k for k in PROVINCE_SLUGS if k != "hcm")

        brands = (
            db.query(CarBrand)
            .filter(CarBrand.is_active.is_(True))
            .options(joinedload(CarBrand.models))
            .all()
        )
        for brand in brands:
            candidates.add(brand.slug)
            for model in brand.models:
                if model.is_active:
                    candidates.add(f"{brand.slug}-{model.slug}")
            for prov_slug in PROVINCE_SLUGS:
                if prov_slug == "hcm":
                    continue
                candidates.add(f"{brand.slug}-{prov_slug}")

        return sorted(candidates)

    def get_indexable_landing_urls(self, db: Session) -> list[dict]:
        cache_key = "seo:sitemap:landing_urls"
        cached = cache_service.get(cache_key)
        if cached is not None:
            return cached

        urls: list[dict] = []
        for slug in self._landing_candidates(db):
            parsed = seo_landing_service.parse_slug(db, slug)
            if not parsed:
                continue
            _, total, _ = listing_service.search_published(db, parsed.search_params)
            if total < MIN_INDEX_LISTINGS:
                continue
            urls.append(
                {
                    "path": f"/mua-ban-oto/{slug}",
                    "changefreq": "daily",
                    "priority": "0.7",
                }
            )

        cache_service.set(cache_key, urls, CACHE_TTL_SEO_SLUGS)
        return urls

    def get_verified_salon_urls(self, db: Session) -> list[dict]:
        rows = (
            db.query(Salon.slug, Salon.updated_at, Salon.verified_at)
            .filter(Salon.is_verified.is_(True))
            .order_by(Salon.updated_at.desc())
            .all()
        )
        return [
            {
                "path": f"/salons/{slug}",
                "lastmod": self._iso(verified_at or updated_at),
                "changefreq": "weekly",
                "priority": "0.6",
            }
            for slug, updated_at, verified_at in rows
        ]

    def get_sitemap_index(self, db: Session) -> list[dict]:
        now = self._iso(datetime.now(timezone.utc))
        sitemaps = [
            {"file": "sitemap-static.xml", "lastmod": now},
        ]
        listing_pages = self.listing_sitemap_pages(db)
        if listing_pages == 1:
            sitemaps.append({"file": "sitemap-listings.xml", "lastmod": now})
        else:
            for p in range(1, listing_pages + 1):
                fname = "sitemap-listings.xml" if p == 1 else f"sitemap-listings-{p}.xml"
                sitemaps.append({"file": fname, "lastmod": now})
        sitemaps.append({"file": "sitemap-seo-pages.xml", "lastmod": now})
        salon_urls = self.get_verified_salon_urls(db)
        if salon_urls:
            sitemaps.append({"file": "sitemap-salons.xml", "lastmod": now})
        return sitemaps


seo_sitemap_service = SeoSitemapService()
