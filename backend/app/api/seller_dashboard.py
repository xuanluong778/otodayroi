from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.serializers import lead_to_response
from app.core.deps import get_current_seller
from app.database import get_db
from app.models import User
from app.schemas import (
    LeadResponse,
    ListingQualityWarning,
    SellerDashboardOverview,
    SellerDashboardStats,
    SellerListingSummary,
    SellerPackageStatus,
)
from app.services.seller_dashboard_service import seller_dashboard_service

router = APIRouter(prefix="/seller/dashboard", tags=["seller-dashboard"])


@router.get("/overview", response_model=SellerDashboardOverview)
def seller_dashboard_overview(
    user: User = Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    data = seller_dashboard_service.get_overview(db, user.id)
    return SellerDashboardOverview(
        stats=SellerDashboardStats(**data["stats"]),
        package_status=SellerPackageStatus(**data["package_status"]),
        recent_listings=[SellerListingSummary(**item) for item in data["recent_listings"]],
        recent_leads=[lead_to_response(l) for l in data["recent_leads"]],
        quality_warnings=[ListingQualityWarning(**w) for w in data["quality_warnings"]],
    )
