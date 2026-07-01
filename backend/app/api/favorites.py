from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.serializers import listing_to_response
from app.core.deps import get_current_user
from app.database import get_db
from app.models import User
from app.schemas import FavoriteCheckResponse, FavoriteListResult, ListingResponse
from app.services.favorite_service import favorite_service

router = APIRouter(prefix="/favorites", tags=["favorites"])


@router.get("", response_model=FavoriteListResult)
def list_favorites(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    listings = favorite_service.list_for_user(db, user)
    return FavoriteListResult(
        items=[listing_to_response(l) for l in listings],
        total=len(listings),
    )


@router.get("/check", response_model=FavoriteCheckResponse)
def check_favorite(
    listing_id: int = Query(..., ge=1),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return FavoriteCheckResponse(
        listing_id=listing_id,
        is_favorited=favorite_service.is_favorited(db, user, listing_id),
    )


@router.post("/{listing_id}", response_model=FavoriteCheckResponse)
def add_favorite(
    listing_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    favorite_service.add(db, user, listing_id)
    return FavoriteCheckResponse(listing_id=listing_id, is_favorited=True)


@router.delete("/{listing_id}", response_model=FavoriteCheckResponse)
def remove_favorite(
    listing_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    favorite_service.remove(db, user, listing_id)
    return FavoriteCheckResponse(listing_id=listing_id, is_favorited=False)
