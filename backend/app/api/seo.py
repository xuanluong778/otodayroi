from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.serializers import listing_to_response
from app.database import get_db
from app.schemas import SeoLandingResponse, SitemapIndexResponse, SitemapUrlsResponse
from app.services.seo_landing_service import seo_landing_service
from app.services.seo_sitemap_service import seo_sitemap_service

router = APIRouter(prefix="/seo", tags=["seo"])


@router.get("/landing/{slug}", response_model=SeoLandingResponse)
def seo_landing(slug: str, db: Session = Depends(get_db)):
    data = seo_landing_service.get_landing(db, slug.strip().lower())
    if not data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy trang SEO")
    return SeoLandingResponse(
        page_type=data["page_type"],
        slug=data["slug"],
        filters=data["filters"],
        title=data["title"],
        h1=data["h1"],
        meta_title=data["meta_title"],
        meta_description=data["meta_description"],
        intro_text=data["intro_text"],
        listings=[listing_to_response(l) for l in data["listings"]],
        total=data["total"],
        related_links=data["related_links"],
        breadcrumb=data["breadcrumb"],
        canonical_url=data["canonical_url"],
        should_index=data["should_index"],
        faq=data["faq"],
    )


@router.get("/sitemap/index", response_model=SitemapIndexResponse)
def sitemap_index(db: Session = Depends(get_db)):
    return SitemapIndexResponse(sitemaps=seo_sitemap_service.get_sitemap_index(db))


@router.get("/sitemap/static", response_model=SitemapUrlsResponse)
def sitemap_static():
    return SitemapUrlsResponse(urls=seo_sitemap_service.get_static_urls())


@router.get("/sitemap/listings", response_model=SitemapUrlsResponse)
def sitemap_listings(page: int = Query(1, ge=1), db: Session = Depends(get_db)):
    urls, total_pages = seo_sitemap_service.get_listing_urls(db, page)
    return SitemapUrlsResponse(urls=urls, total_pages=total_pages)


@router.get("/sitemap/seo-pages", response_model=SitemapUrlsResponse)
def sitemap_seo_pages(db: Session = Depends(get_db)):
    return SitemapUrlsResponse(urls=seo_sitemap_service.get_indexable_landing_urls(db))


@router.get("/sitemap/salons", response_model=SitemapUrlsResponse)
def sitemap_salons(db: Session = Depends(get_db)):
    return SitemapUrlsResponse(urls=seo_sitemap_service.get_verified_salon_urls(db))
