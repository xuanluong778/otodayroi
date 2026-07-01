from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from sqlalchemy.orm import Session



from app.core.deps import get_current_user

from app.database import get_db

from app.models import User

from app.models.enums import ListingStatus

from app.schemas import CarImageResponse

from app.services.listing_service import listing_service

from app.services.quota_service import QuotaExceededError, quota_service

from app.services.storage_service import storage_service



router = APIRouter(prefix="/uploads", tags=["uploads"])



ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}

MAX_FILE_SIZE = 10 * 1024 * 1024





@router.post("/listings/{listing_id}/images", response_model=CarImageResponse)

async def upload_listing_image(

    listing_id: int,

    file: UploadFile = File(...),

    is_primary: bool = False,

    user: User = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    listing = listing_service.get_by_id(db, listing_id)

    if not listing or listing.seller_id != user.id:

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")

    if listing.status not in (ListingStatus.draft, ListingStatus.rejected):

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không thể tải ảnh ở trạng thái hiện tại")



    try:

        quota_service.assert_can_add_image(db, user.id, listing)

    except QuotaExceededError as exc:

        raise HTTPException(

            status_code=status.HTTP_402_PAYMENT_REQUIRED,

            detail={"code": exc.code, "message": exc.message},

        ) from exc



    if file.content_type not in ALLOWED_TYPES:

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Định dạng file không hợp lệ")



    content = await file.read()

    if len(content) > MAX_FILE_SIZE:

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File quá lớn (tối đa 10MB)")



    import io



    storage_key, public_url = storage_service.upload_image(

        io.BytesIO(content),

        file.filename or "image.jpg",

        file.content_type or "image/jpeg",

        listing_id,

    )



    image = listing_service.add_image(db, listing, public_url, storage_key, is_primary)

    return CarImageResponse.model_validate(image)

