import math
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.serializers import lead_to_response
from app.core.deps import get_current_seller
from app.database import get_db
from app.models import User
from app.models.enums import LeadSource, LeadStatus, UserRole
from app.schemas import LeadListResult, LeadResponse, LeadStatsResponse, LeadUpdate
from app.services.lead_service import LeadSearchParams, lead_service

router = APIRouter(prefix="/seller/leads", tags=["seller-leads"])


def _seller_scope_id(user: User) -> int | None:
    return None if user.role == UserRole.admin else user.id


@router.get("/stats", response_model=LeadStatsResponse)
def seller_lead_stats(user: User = Depends(get_current_seller), db: Session = Depends(get_db)):
    return LeadStatsResponse(**lead_service.get_stats(db, _seller_scope_id(user)))


@router.get("", response_model=LeadListResult)
def list_seller_leads(
    status: LeadStatus | None = None,
    listing_id: int | None = None,
    source: LeadSource | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    user: User = Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    if user.role != UserRole.admin:
        try:
            from app.services.quota_service import QuotaExceededError, quota_service

            quota_service.assert_can_use_lead_crm(db, user.id)
        except QuotaExceededError as exc:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail={"code": exc.code, "message": exc.message},
            ) from exc
    params = LeadSearchParams(
        status=status,
        listing_id=listing_id,
        source=source,
        date_from=date_from,
        date_to=date_to,
        page=page,
        limit=limit,
        seller_id=_seller_scope_id(user),
    )
    leads, total = lead_service.list_leads(db, params)
    total_pages = math.ceil(total / limit) if total > 0 else 0
    return LeadListResult(
        items=[lead_to_response(l) for l in leads],
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
    )


@router.get("/{lead_id}", response_model=LeadResponse)
def get_seller_lead(
    lead_id: int,
    user: User = Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    lead = lead_service.get_by_id(db, lead_id)
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy lead")
    lead_service.assert_seller_access(lead, user)
    return lead_to_response(lead)


@router.patch("/{lead_id}", response_model=LeadResponse)
def update_seller_lead(
    lead_id: int,
    body: LeadUpdate,
    user: User = Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    lead = lead_service.get_by_id(db, lead_id)
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy lead")
    lead_service.assert_seller_access(lead, user)

    if body.status is None and body.note is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không có thay đổi")

    updated = lead_service.update_lead(
        db,
        lead,
        status=body.status,
        note=body.note,
        changed_by=user,
        status_note=body.status_note,
    )
    return lead_to_response(updated)
