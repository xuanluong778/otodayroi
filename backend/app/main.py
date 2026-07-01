import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import admin, ai, auth, cars, favorites, listing_ai, listings, payments, seller_dashboard, seller_leads, seller_salon, salons, seo, uploads
from app.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Ôtô Đây Rồi API",
    description="API sàn mua bán ô tô cũ và mới",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(listings.router, prefix="/api/v1")
app.include_router(listing_ai.router, prefix="/api/v1")
app.include_router(uploads.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(cars.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")
app.include_router(favorites.router, prefix="/api/v1")
app.include_router(seller_leads.router, prefix="/api/v1")
app.include_router(seller_dashboard.router, prefix="/api/v1")
app.include_router(seller_salon.router, prefix="/api/v1")
app.include_router(salons.router, prefix="/api/v1")
app.include_router(seo.router, prefix="/api/v1")
app.include_router(payments.router, prefix="/api/v1")


@app.get("/health")
def health():
    return {"status": "ok"}
