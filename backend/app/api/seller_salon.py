import io

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_seller
from app.database import get_db
from app.models import User
from app.schemas import SalonResponse, SalonUpdate
from app.services.salon_service import salon_service
from app.services.storage_service import storage_service

router = APIRouter(prefix="/seller/salon", tags=["seller-salon"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE = 10 * 1024 * 1024


def _salon_response(salon) -> SalonResponse:
    owner = salon.owner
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
        owner_name=owner.full_name if owner else None,
        owner_email=owner.email if owner else None,
    )


@router.get("", response_model=SalonResponse | None)
def get_my_salon(
    user: User = Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    salon = salon_service.get_by_owner(db, user.id)
    if not salon:
        return None
    return _salon_response(salon)


@router.patch("", response_model=SalonResponse)
def update_my_salon(
    data: SalonUpdate,
    user: User = Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    if not data.model_dump(exclude_unset=True):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không có dữ liệu cập nhật")
    from app.services.quota_service import QuotaExceededError, quota_service

    existing = salon_service.get_by_owner(db, user.id)
    if not existing:
        try:
            quota_service.assert_can_create_salon_page(db, user.id)
        except QuotaExceededError as exc:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail={"code": exc.code, "message": exc.message},
            ) from exc
    salon = salon_service.create_or_update(db, user, data)
    salon = salon_service.get_by_owner(db, user.id)
    return _salon_response(salon)


async def _upload_salon_image(
    db: Session,
    user: User,
    file: UploadFile,
    asset: str,
) -> SalonResponse:
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Định dạng file không hợp lệ")

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File quá lớn (tối đa 10MB)")

    salon = salon_service.get_by_owner(db, user.id)
    if not salon:
        salon = salon_service.create_or_update(db, user, SalonUpdate(name=user.full_name))

    storage_key, public_url = storage_service.upload_salon_asset(
        io.BytesIO(content),
        file.filename or f"{asset}.jpg",
        file.content_type or "image/jpeg",
        salon.id,
        asset,
    )
    salon = salon_service.update_image(db, salon, asset, public_url)
    salon = salon_service.get_by_owner(db, user.id)
    return _salon_response(salon)


@router.post("/logo", response_model=SalonResponse)
async def upload_salon_logo(
    file: UploadFile = File(...),
    user: User = Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    return await _upload_salon_image(db, user, file, "logo")


@router.post("/cover", response_model=SalonResponse)
async def upload_salon_cover(
    file: UploadFile = File(...),
    user: User = Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    return await _upload_salon_image(db, user, file, "cover")
