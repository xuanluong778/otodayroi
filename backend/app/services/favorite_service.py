from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import CarListing, FavoriteListing, User
from app.models.enums import ListingStatus
from app.services.listing_service import listing_service


class FavoriteService:
    def _published_listing(self, db: Session, listing_id: int) -> CarListing | None:
        return (
            db.query(CarListing)
            .filter(CarListing.id == listing_id, CarListing.status == ListingStatus.published)
            .first()
        )

    def add(self, db: Session, user: User, listing_id: int) -> FavoriteListing:
        listing = self._published_listing(db, listing_id)
        if not listing:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy xe")

        existing = (
            db.query(FavoriteListing)
            .filter(FavoriteListing.user_id == user.id, FavoriteListing.listing_id == listing_id)
            .first()
        )
        if existing:
            return existing

        favorite = FavoriteListing(user_id=user.id, listing_id=listing_id)
        listing.favorite_count = (listing.favorite_count or 0) + 1
        db.add(favorite)
        db.commit()
        db.refresh(favorite)
        return favorite

    def remove(self, db: Session, user: User, listing_id: int) -> bool:
        favorite = (
            db.query(FavoriteListing)
            .filter(FavoriteListing.user_id == user.id, FavoriteListing.listing_id == listing_id)
            .first()
        )
        if not favorite:
            return False

        listing = db.query(CarListing).filter(CarListing.id == listing_id).first()
        if listing and listing.favorite_count > 0:
            listing.favorite_count -= 1

        db.delete(favorite)
        db.commit()
        return True

    def list_for_user(self, db: Session, user: User) -> list[CarListing]:
        favorites = (
            db.query(FavoriteListing)
            .filter(FavoriteListing.user_id == user.id)
            .order_by(FavoriteListing.created_at.desc())
            .all()
        )
        if not favorites:
            return []

        ids = [f.listing_id for f in favorites]
        listings = (
            db.query(CarListing)
            .options(*listing_service._listing_load_options())
            .filter(CarListing.id.in_(ids), CarListing.status == ListingStatus.published)
            .all()
        )
        listing_map = {l.id: l for l in listings}
        return [listing_map[i] for i in ids if i in listing_map]

    def is_favorited(self, db: Session, user: User, listing_id: int) -> bool:
        return (
            db.query(FavoriteListing)
            .filter(FavoriteListing.user_id == user.id, FavoriteListing.listing_id == listing_id)
            .first()
            is not None
        )

    def favorited_ids(self, db: Session, user: User) -> set[int]:
        rows = (
            db.query(FavoriteListing.listing_id)
            .filter(FavoriteListing.user_id == user.id)
            .all()
        )
        return {r[0] for r in rows}


favorite_service = FavoriteService()
