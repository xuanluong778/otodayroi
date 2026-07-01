import math



from fastapi import APIRouter, Depends, HTTPException, status

from sqlalchemy.orm import Session



from app.api.serializers import listing_to_response

from app.core.deps import get_current_user

from app.database import get_db

from app.models import User

from app.models.enums import ListingStatus

from app.schemas import (

    ListingCreate,

    ListingReject,

    ListingResponse,

    ListingUpdate,

)

from app.services.listing_service import listing_service



router = APIRouter(prefix="/listings", tags=["listings"])





@router.get("/mine", response_model=list[ListingResponse])

def my_listings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):

    listings = listing_service.get_seller_listings(db, user.id)

    return [listing_to_response(l) for l in listings]





@router.post("", response_model=ListingResponse, status_code=status.HTTP_201_CREATED)

def create_listing(

    data: ListingCreate,

    user: User = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    listing = listing_service.create(db, user, data)

    loaded = listing_service.get_by_id(db, listing.id)

    if not loaded:

        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Tạo tin thất bại")

    return listing_to_response(loaded)





@router.get("/{listing_id}", response_model=ListingResponse)

def get_listing(

    listing_id: int,

    user: User = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    listing = listing_service.get_by_id(db, listing_id)

    if not listing or listing.seller_id != user.id:

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")

    return listing_to_response(listing)





@router.patch("/{listing_id}", response_model=ListingResponse)

def update_listing(

    listing_id: int,

    data: ListingUpdate,

    user: User = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    listing = listing_service.get_by_id(db, listing_id)

    if not listing or listing.seller_id != user.id:

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")

    if listing.status not in (ListingStatus.draft, ListingStatus.rejected, ListingStatus.changes_requested):

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không thể sửa tin ở trạng thái hiện tại")

    listing_service.update(db, listing, data)

    loaded = listing_service.get_by_id(db, listing_id)

    return listing_to_response(loaded)





@router.post("/{listing_id}/submit", response_model=ListingResponse)

def submit_listing(

    listing_id: int,

    user: User = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    listing = listing_service.get_by_id(db, listing_id)

    if not listing or listing.seller_id != user.id:

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")

    if listing.status not in (ListingStatus.draft, ListingStatus.rejected, ListingStatus.changes_requested):

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không thể gửi duyệt tin này")

    if not listing.images:

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cần ít nhất một ảnh xe")

    listing_service.submit_for_review(db, listing)

    loaded = listing_service.get_by_id(db, listing_id)

    return listing_to_response(loaded)


