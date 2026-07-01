import math
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.serializers import admin_listing_to_response, lead_to_response, listing_to_response
from app.core.deps import get_current_admin
from app.database import get_db
from app.models import User
from app.models.enums import AdminActionType, LeadSource, LeadStatus, ListingStatus, UserRole
from app.schemas import (
    AdminDashboardResponse,
    AdminListingResponse,
    AdminListingSearchParams,
    AdminListingSearchResult,
    AdminLogListResult,
    AdminLogResponse,
    AdminLogSearchParams,
    AdminUserListResult,
    AdminUserResponse,
    AdminUserRoleUpdate,
    AdminUserStatusUpdate,
    AdminGrantSubscriptionRequest,
    LeadListResult,
    ListingModerationLogResponse,
    ListingReject,
    ListingResponse,
    ListingSearchResult,
    PackageResponse,
    PaymentDetailResponse,
    SalonListResult,
    SalonReject,
    SalonResponse,
)
from app.services.admin_service import admin_service
from app.services.lead_service import LeadSearchParams, lead_service
from app.services.listing_service import listing_service
from app.services.salon_service import salon_service

router = APIRouter(prefix="/admin", tags=["admin"])


def _admin_listing_result(
    listings, total: int, page: int, limit: int, quality_map: dict | None = None
) -> AdminListingSearchResult:
    total_pages = math.ceil(total / limit) if total > 0 else 0
    quality_map = quality_map or {}
    return AdminListingSearchResult(
        items=[
            admin_listing_to_response(l, quality_map.get(l.id)) for l in listings
        ],
        total=total,
        page=page,
        limit=limit,
        page_size=limit,
        total_pages=total_pages,
    )


def _listing_result(listings, total: int, page: int, limit: int) -> ListingSearchResult:
    total_pages = math.ceil(total / limit) if total > 0 else 0
    return ListingSearchResult(
        items=[listing_to_response(l) for l in listings],
        total=total,
        page=page,
        limit=limit,
        page_size=limit,
        total_pages=total_pages,
    )


@router.get("/dashboard", response_model=AdminDashboardResponse)
def admin_dashboard(admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    return AdminDashboardResponse(**admin_service.get_dashboard_stats(db))


@router.get("/users", response_model=AdminUserListResult)
def list_users(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    items, total = admin_service.get_users(db, page=page, limit=limit)
    total_pages = math.ceil(total / limit) if total > 0 else 0
    return AdminUserListResult(
        items=[AdminUserResponse(**item) for item in items],
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
    )


@router.put("/users/{user_id}/status", response_model=AdminUserResponse)
def update_user_status(
    user_id: int,
    data: AdminUserStatusUpdate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    user = admin_service.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy người dùng")
    if user.id == admin.id and not data.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không thể khóa tài khoản admin của bạn")
    user = admin_service.set_user_status(db, user, data.is_active)
    action = AdminActionType.unlock_user if data.is_active else AdminActionType.lock_user
    admin_service.log_action(db, admin, action, "user", user.id, {"is_active": data.is_active})
    return _user_response(db, user)


@router.put("/users/{user_id}/role", response_model=AdminUserResponse)
def update_user_role(
    user_id: int,
    data: AdminUserRoleUpdate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    user = admin_service.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy người dùng")
    if user.id == admin.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không thể đổi role của chính bạn")
    old_role = user.role.value
    user = admin_service.set_user_role(db, user, data.role)
    admin_service.log_action(
        db, admin, AdminActionType.change_role, "user", user.id, {"old_role": old_role, "new_role": data.role.value}
    )
    return _user_response(db, user)


def _user_response(db: Session, user: User) -> AdminUserResponse:
    from sqlalchemy import func
    from app.models import CarListing

    listing_count = (
        db.query(func.count(CarListing.id)).filter(CarListing.seller_id == user.id).scalar() or 0
    )
    return AdminUserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        role=user.role,
        is_active=user.is_active,
        listing_count=listing_count,
        created_at=user.created_at,
    )


@router.get("/listings/pending", response_model=AdminListingSearchResult)
def pending_listings(
    seller_id: int | None = None,
    province: str | None = None,
    quality_score_min: int | None = Query(default=None, ge=0, le=100),
    quality_score_max: int | None = Query(default=None, ge=0, le=100),
    has_images: bool | None = None,
    suspected_duplicate: bool | None = None,
    created_from: datetime | None = None,
    created_to: datetime | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    params = AdminListingSearchParams(
        status=ListingStatus.pending_review,
        seller_id=seller_id,
        province=province,
        quality_score_min=quality_score_min,
        quality_score_max=quality_score_max,
        has_images=has_images,
        suspected_duplicate=suspected_duplicate,
        created_from=created_from,
        created_to=created_to,
        page=page,
        limit=limit,
    )
    listings, total, quality_map = admin_service.search_listings(db, params)
    return _admin_listing_result(listings, total, page, limit, quality_map)


@router.get("/listings/{listing_id}", response_model=AdminListingResponse)
def get_listing_detail(
    listing_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    listing = listing_service.get_by_id(db, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")
    return admin_listing_to_response(listing)


@router.get("/listings", response_model=AdminListingSearchResult)
def list_listings(
    q: str | None = None,
    status: ListingStatus | None = None,
    brand_id: int | None = None,
    price_min: int | None = None,
    price_max: int | None = None,
    province: str | None = None,
    seller_id: int | None = None,
    quality_score_min: int | None = Query(default=None, ge=0, le=100),
    quality_score_max: int | None = Query(default=None, ge=0, le=100),
    has_images: bool | None = None,
    suspected_duplicate: bool | None = None,
    created_from: datetime | None = None,
    created_to: datetime | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    params = AdminListingSearchParams(
        q=q,
        status=status,
        brand_id=brand_id,
        price_min=price_min,
        price_max=price_max,
        province=province,
        seller_id=seller_id,
        quality_score_min=quality_score_min,
        quality_score_max=quality_score_max,
        has_images=has_images,
        suspected_duplicate=suspected_duplicate,
        created_from=created_from,
        created_to=created_to,
        page=page,
        limit=limit,
    )
    listings, total, quality_map = admin_service.search_listings(db, params)
    return _admin_listing_result(listings, total, page, limit, quality_map)


@router.put("/listings/{listing_id}/approve", response_model=AdminListingResponse)
def approve_listing(
    listing_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    listing = listing_service.get_by_id(db, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")
    if listing.status != ListingStatus.pending_review:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Tin không ở trạng thái chờ duyệt")
    listing_service.approve(db, listing)
    admin_service.log_action(db, admin, AdminActionType.approve_listing, "listing", listing_id)
    loaded = listing_service.get_by_id(db, listing_id)
    return admin_listing_to_response(loaded)


@router.put("/listings/{listing_id}/reject", response_model=AdminListingResponse)
def reject_listing(
    listing_id: int,
    data: ListingReject,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    listing = listing_service.get_by_id(db, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")
    if listing.status != ListingStatus.pending_review:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Chỉ từ chối tin đang chờ duyệt")
    listing_service.reject(db, listing, data.reason)
    admin_service.log_action(
        db, admin, AdminActionType.reject_listing, "listing", listing_id, {"reason": data.reason}
    )
    loaded = listing_service.get_by_id(db, listing_id)
    return admin_listing_to_response(loaded)


@router.put("/listings/{listing_id}/request-changes", response_model=AdminListingResponse)
def request_listing_changes(
    listing_id: int,
    data: ListingReject,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    listing = listing_service.get_by_id(db, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")
    if listing.status != ListingStatus.pending_review:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Chỉ yêu cầu sửa tin đang chờ duyệt")
    listing_service.request_changes(db, listing, data.reason)
    admin_service.log_action(
        db,
        admin,
        AdminActionType.request_changes_listing,
        "listing",
        listing_id,
        {"reason": data.reason},
    )
    loaded = listing_service.get_by_id(db, listing_id)
    return admin_listing_to_response(loaded)


@router.get("/listings/{listing_id}/moderation-logs", response_model=list[ListingModerationLogResponse])
def listing_moderation_logs(
    listing_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    listing = listing_service.get_by_id(db, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")
    logs = admin_service.get_listing_moderation_logs(db, listing_id)
    return [
        ListingModerationLogResponse(
            id=log.id,
            admin_id=log.admin_id,
            admin_name=log.admin.full_name if log.admin else None,
            action=log.action.value,
            details=log.details,
            created_at=log.created_at,
        )
        for log in logs
    ]


@router.put("/listings/{listing_id}/hide", response_model=AdminListingResponse)
def hide_listing(
    listing_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    listing = listing_service.get_by_id(db, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")
    if listing.status not in (ListingStatus.published, ListingStatus.pending_review):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không thể ẩn tin ở trạng thái hiện tại")
    admin_service.hide_listing(db, listing)
    admin_service.log_action(db, admin, AdminActionType.hide_listing, "listing", listing_id)
    loaded = listing_service.get_by_id(db, listing_id)
    return admin_listing_to_response(loaded)


@router.get("/logs", response_model=AdminLogListResult)
def admin_logs(
    page: int = Query(1, ge=1),
    limit: int = Query(30, ge=1, le=100),
    target_type: str | None = None,
    target_id: int | None = None,
    action: str | None = None,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    params = AdminLogSearchParams(
        page=page, limit=limit, target_type=target_type, target_id=target_id, action=action
    )
    logs, total = admin_service.get_logs(db, params)
    total_pages = math.ceil(total / limit) if total > 0 else 0
    items = [
        AdminLogResponse(
            id=log.id,
            admin_id=log.admin_id,
            action=log.action.value,
            target_type=log.target_type,
            target_id=log.target_id,
            details=log.details,
            created_at=log.created_at,
            admin_name=log.admin.full_name if log.admin else None,
        )
        for log in logs
    ]
    return AdminLogListResult(items=items, total=total, page=page, limit=limit, total_pages=total_pages)


@router.get("/packages", response_model=list[PackageResponse])
def admin_list_packages(admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    from app.models import ListingPackage

    packages = db.query(ListingPackage).order_by(ListingPackage.price.asc()).all()
    return [PackageResponse.model_validate(p) for p in packages]


@router.patch("/packages/{package_id}", response_model=PackageResponse)
def admin_update_package(
    package_id: int,
    is_active: bool | None = None,
    price: int | None = None,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    from app.models import ListingPackage

    package = db.query(ListingPackage).filter(ListingPackage.id == package_id).first()
    if not package:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy gói")
    if is_active is not None:
        package.is_active = is_active
    if price is not None:
        package.price = price
    db.commit()
    db.refresh(package)
    return PackageResponse.model_validate(package)


@router.get("/payments", response_model=list[PaymentDetailResponse])
def admin_list_payments(
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
    limit: int = Query(50, ge=1, le=100),
):
    from app.models import Payment

    payments = db.query(Payment).order_by(Payment.created_at.desc()).limit(limit).all()
    return [PaymentDetailResponse.from_orm_payment(p) for p in payments]


@router.get("/users/{user_id}/quota")
def admin_user_quota(
    user_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    from app.services.quota_service import quota_service

    user = admin_service.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy người dùng")
    return quota_service.get_quota_snapshot(db, user_id)


@router.post("/users/{user_id}/grant-subscription")
def admin_grant_subscription(
    user_id: int,
    data: AdminGrantSubscriptionRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    from app.models import ListingPackage
    from app.services.subscription_service import subscription_service
    from app.services.quota_service import quota_service

    user = admin_service.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy người dùng")
    package = db.query(ListingPackage).filter(ListingPackage.slug == data.package_slug).first()
    if not package:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy gói")
    sub = subscription_service.activate_subscription(
        db, user_id, package, duration_days=data.duration_days
    )
    admin_service.log_action(
        db,
        admin,
        AdminActionType.grant_subscription,
        "user",
        user_id,
        {"package_slug": data.package_slug, "subscription_id": sub.id},
    )
    return quota_service.get_quota_snapshot(db, user_id)


@router.get("/leads", response_model=LeadListResult)
def admin_list_leads(
    status: LeadStatus | None = None,
    listing_id: int | None = None,
    source: LeadSource | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    params = LeadSearchParams(
        status=status,
        listing_id=listing_id,
        source=source,
        date_from=date_from,
        date_to=date_to,
        page=page,
        limit=limit,
        seller_id=None,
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


# Backward compatibility for existing frontend POST routes
@router.get("/salons", response_model=SalonListResult)
def admin_list_salons(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    salons, total = salon_service.list_all(db, page=page, limit=limit)
    total_pages = math.ceil(total / limit) if total > 0 else 0
    items = [
        SalonResponse(
            id=s.id,
            owner_user_id=s.owner_user_id,
            name=s.name,
            slug=s.slug,
            logo_url=s.logo_url,
            cover_url=s.cover_url,
            phone=s.phone,
            zalo_phone=s.zalo_phone,
            address=s.address,
            province=s.province,
            district=s.district,
            description=s.description,
            business_license_status=s.business_license_status,
            is_verified=s.is_verified,
            verified_at=s.verified_at,
            created_at=s.created_at,
            updated_at=s.updated_at,
            listing_count=0,
            owner_name=s.owner.full_name if s.owner else None,
            owner_email=s.owner.email if s.owner else None,
        )
        for s in salons
    ]
    return SalonListResult(items=items, total=total, page=page, limit=limit, total_pages=total_pages)


@router.patch("/salons/{salon_id}/verify", response_model=SalonResponse)
def admin_verify_salon(
    salon_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    salon = salon_service.get_by_id(db, salon_id)
    if not salon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy salon")
    salon = salon_service.verify(db, salon)
    salon = salon_service.get_by_owner(db, salon.owner_user_id)
    return SalonResponse(
        id=salon.id,
        owner_user_id=salon.owner_user_id,
        name=salon.name,
        slug=salon.slug,
        logo_url=salon.logo_url,
        cover_url=salon.cover_url,
        phone=salon.phone,
        zalo_phone=salon.zalo_phone,
        address=salon.address,
        province=salon.province,
        district=salon.district,
        description=salon.description,
        business_license_status=salon.business_license_status,
        is_verified=salon.is_verified,
        verified_at=salon.verified_at,
        created_at=salon.created_at,
        updated_at=salon.updated_at,
        listing_count=0,
        owner_name=salon.owner.full_name if salon.owner else None,
        owner_email=salon.owner.email if salon.owner else None,
    )


@router.patch("/salons/{salon_id}/reject", response_model=SalonResponse)
def admin_reject_salon(
    salon_id: int,
    data: SalonReject,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    salon = salon_service.get_by_id(db, salon_id)
    if not salon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy salon")
    salon = salon_service.reject(db, salon, data.reason)
    salon = salon_service.get_by_owner(db, salon.owner_user_id)
    return SalonResponse(
        id=salon.id,
        owner_user_id=salon.owner_user_id,
        name=salon.name,
        slug=salon.slug,
        logo_url=salon.logo_url,
        cover_url=salon.cover_url,
        phone=salon.phone,
        zalo_phone=salon.zalo_phone,
        address=salon.address,
        province=salon.province,
        district=salon.district,
        description=salon.description,
        business_license_status=salon.business_license_status,
        is_verified=salon.is_verified,
        verified_at=salon.verified_at,
        created_at=salon.created_at,
        updated_at=salon.updated_at,
        listing_count=0,
        owner_name=salon.owner.full_name if salon.owner else None,
        owner_email=salon.owner.email if salon.owner else None,
    )


@router.post("/listings/{listing_id}/approve", response_model=AdminListingResponse, include_in_schema=False)
def approve_listing_post(
    listing_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return approve_listing(listing_id, admin, db)


@router.post("/listings/{listing_id}/reject", response_model=AdminListingResponse, include_in_schema=False)
def reject_listing_post(
    listing_id: int,
    data: ListingReject,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return reject_listing(listing_id, data, admin, db)
