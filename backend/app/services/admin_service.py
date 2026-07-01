import math

from datetime import datetime



from sqlalchemy import func

from sqlalchemy.orm import Session, joinedload



from app.models import AdminLog, CarListing, User

from app.models.enums import AdminActionType, ListingStatus, UserRole

from app.schemas import AdminListingSearchParams, AdminLogSearchParams

from app.services.cache_service import cache_service

from app.services.listing_quality_service import listing_quality_service

from app.services.listing_service import listing_service

from app.services.search_service import search_service





class AdminService:

    def log_action(

        self,

        db: Session,

        admin: User | None,

        target_type: str,

        target_id: int,

        details: dict | None = None,

    ) -> AdminLog:

        entry = AdminLog(

            admin_id=admin.id if admin else None,

            action=action,

            target_type=target_type,

            target_id=target_id,

            details=details,

        )

        db.add(entry)

        db.commit()

        db.refresh(entry)

        return entry



    def get_dashboard_stats(self, db: Session) -> dict:

        total_users = db.query(func.count(User.id)).scalar() or 0

        total_sellers = (

            db.query(func.count(User.id)).filter(User.role == UserRole.seller).scalar() or 0

        )

        total_listings = db.query(func.count(CarListing.id)).scalar() or 0

        pending_listings = (

            db.query(func.count(CarListing.id))

            .filter(CarListing.status == ListingStatus.pending_review)

            .scalar()

            or 0

        )

        published_listings = (

            db.query(func.count(CarListing.id))

            .filter(CarListing.status == ListingStatus.published)

            .scalar()

            or 0

        )

        rejected_listings = (

            db.query(func.count(CarListing.id))

            .filter(CarListing.status == ListingStatus.rejected)

            .scalar()

            or 0

        )

        return {

            "total_users": total_users,

            "total_sellers": total_sellers,

            "total_listings": total_listings,

            "pending_listings": pending_listings,

            "published_listings": published_listings,

            "rejected_listings": rejected_listings,

        }



    def get_users(self, db: Session, page: int = 1, limit: int = 20) -> tuple[list[dict], int]:

        listing_counts = (

            db.query(CarListing.seller_id, func.count(CarListing.id).label("listing_count"))

            .group_by(CarListing.seller_id)

            .subquery()

        )

        query = db.query(User, listing_counts.c.listing_count).outerjoin(

            listing_counts, User.id == listing_counts.c.seller_id

        )

        total = query.count()

        rows = (

            query.order_by(User.created_at.desc())

            .offset((page - 1) * limit)

            .limit(limit)

            .all()

        )

        items = []

        for user, listing_count in rows:

            items.append(

                {

                    "id": user.id,

                    "email": user.email,

                    "full_name": user.full_name,

                    "phone": user.phone,

                    "role": user.role,

                    "is_active": user.is_active,

                    "listing_count": listing_count or 0,

                    "created_at": user.created_at,

                }

            )

        return items, total



    def set_user_status(self, db: Session, user: User, is_active: bool) -> User:

        user.is_active = is_active

        db.commit()

        db.refresh(user)

        return user



    def set_user_role(self, db: Session, user: User, role: UserRole) -> User:

        user.role = role

        db.commit()

        db.refresh(user)

        return user



    def get_user_by_id(self, db: Session, user_id: int) -> User | None:

        return db.query(User).filter(User.id == user_id).first()



    def _base_listing_query(self, db: Session, params: AdminListingSearchParams):

        query = db.query(CarListing).options(*listing_service._listing_load_options())



        if params.status:

            query = query.filter(CarListing.status == params.status)

        if params.brand_id:

            query = query.filter(CarListing.brand_id == params.brand_id)

        if params.price_min:

            query = query.filter(CarListing.price >= params.price_min)

        if params.price_max:

            query = query.filter(CarListing.price <= params.price_max)

        if params.province:

            query = query.filter(CarListing.province == params.province)

        if params.seller_id:

            query = query.filter(CarListing.seller_id == params.seller_id)

        if params.q:

            term = f"%{params.q.strip()}%"

            query = query.filter(CarListing.title.ilike(term))

        if params.created_from:

            query = query.filter(CarListing.created_at >= params.created_from)

        if params.created_to:

            query = query.filter(CarListing.created_at <= params.created_to)

        return query



    def _needs_quality_filter(self, params: AdminListingSearchParams) -> bool:

        return any(

            [

                params.quality_score_min is not None,

                params.quality_score_max is not None,

                params.has_images is not None,

                params.suspected_duplicate is not None,

            ]

        )



    def _apply_quality_filters(

        self, db: Session, listings: list[CarListing], params: AdminListingSearchParams

    ) -> list[tuple[CarListing, object]]:

        quality_map = listing_quality_service.evaluate_batch(db, listings)

        rows: list[tuple[CarListing, object]] = []

        for listing in listings:

            result = quality_map[listing.id]

            if params.has_images is True and not listing.images:

                continue

            if params.has_images is False and listing.images:

                continue

            if params.suspected_duplicate is True and not result.suspected_duplicate:

                continue

            if params.suspected_duplicate is False and result.suspected_duplicate:

                continue

            if params.quality_score_min is not None and result.quality_score < params.quality_score_min:

                continue

            if params.quality_score_max is not None and result.quality_score > params.quality_score_max:

                continue

            rows.append((listing, result))

        return rows



    def search_listings(

        self, db: Session, params: AdminListingSearchParams

    ) -> tuple[list[CarListing], int, dict[int, object]]:

        quality_map: dict[int, object] = {}



        if self._needs_quality_filter(params):

            query = self._base_listing_query(db, params)

            all_listings = query.order_by(CarListing.created_at.desc()).all()

            filtered = self._apply_quality_filters(db, all_listings, params)

            total = len(filtered)

            start = (params.page - 1) * params.limit

            page_rows = filtered[start : start + params.limit]

            listings = [row[0] for row in page_rows]

            quality_map = {listing.id: result for listing, result in page_rows}

            return listings, total, quality_map



        query = self._base_listing_query(db, params)

        total = query.count()

        listings = (

            query.order_by(CarListing.created_at.desc())

            .offset((params.page - 1) * params.limit)

            .limit(params.limit)

            .all()

        )

        if listings:

            quality_map = listing_quality_service.evaluate_batch(db, listings)

        return listings, total, quality_map



    def hide_listing(self, db: Session, listing: CarListing) -> CarListing:

        listing.status = ListingStatus.hidden

        db.commit()

        db.refresh(listing)

        search_service.remove_listing(listing.id)

        cache_service.delete_pattern("listings:*")

        cache_service.delete_pattern("filters:*")

        return listing



    def get_logs(self, db: Session, params: AdminLogSearchParams) -> tuple[list[AdminLog], int]:

        query = db.query(AdminLog).options(joinedload(AdminLog.admin))

        if params.target_type:

            query = query.filter(AdminLog.target_type == params.target_type)

        if params.target_id is not None:

            query = query.filter(AdminLog.target_id == params.target_id)

        if params.action:

            query = query.filter(AdminLog.action == params.action)

        total = query.count()

        logs = (

            query.order_by(AdminLog.created_at.desc())

            .offset((params.page - 1) * params.limit)

            .limit(params.limit)

            .all()

        )

        return logs, total



    def get_listing_moderation_logs(self, db: Session, listing_id: int) -> list[AdminLog]:

        moderation_actions = (

            AdminActionType.approve_listing,

            AdminActionType.reject_listing,

            AdminActionType.request_changes_listing,

            AdminActionType.hide_listing,

        )

        return (

            db.query(AdminLog)

            .options(joinedload(AdminLog.admin))

            .filter(

                AdminLog.target_type == "listing",

                AdminLog.target_id == listing_id,

                AdminLog.action.in_(moderation_actions),

            )

            .order_by(AdminLog.created_at.desc())

            .all()

        )





admin_service = AdminService()

