from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from app.models import CarListing, Lead, LeadStatusLog, User
from app.models.enums import LeadSource, LeadStatus, ListingStatus, ListingTrackEvent


class LeadSearchParams:
    def __init__(
        self,
        status: LeadStatus | None = None,
        listing_id: int | None = None,
        source: LeadSource | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        page: int = 1,
        limit: int = 20,
        seller_id: int | None = None,
    ):
        self.status = status
        self.listing_id = listing_id
        self.source = source
        self.date_from = date_from
        self.date_to = date_to
        self.page = page
        self.limit = limit
        self.seller_id = seller_id


class LeadService:
    def _track_event_to_source(self, event_type: str) -> LeadSource | None:
        if event_type == ListingTrackEvent.phone_click.value:
            return LeadSource.phone_click
        if event_type == ListingTrackEvent.zalo_click.value:
            return LeadSource.zalo_click
        if event_type == ListingTrackEvent.contact_submit.value:
            return LeadSource.contact_form
        return None

    def _increment_listing_counter(self, listing: CarListing, source: LeadSource) -> None:
        if source == LeadSource.phone_click:
            listing.phone_click_count = (listing.phone_click_count or 0) + 1
        elif source == LeadSource.zalo_click:
            listing.zalo_click_count = (listing.zalo_click_count or 0) + 1
        else:
            listing.contact_count = (listing.contact_count or 0) + 1

    def _listing_query_options(self):
        from app.services.listing_service import listing_service

        return joinedload(Lead.listing).joinedload(CarListing.brand), joinedload(Lead.listing).joinedload(
            CarListing.model
        ), joinedload(Lead.listing).joinedload(CarListing.images), joinedload(Lead.status_logs), joinedload(
            Lead.buyer
        )

    def create_lead(
        self,
        db: Session,
        listing: CarListing,
        source: LeadSource,
        *,
        buyer: User | None = None,
        buyer_name: str | None = None,
        buyer_phone: str | None = None,
        buyer_email: str | None = None,
        message: str | None = None,
        increment_counter: bool = True,
    ) -> Lead:
        if listing.status != ListingStatus.published:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Tin xe không khả dụng")

        resolved_name = buyer_name or (buyer.full_name if buyer else None)
        resolved_phone = buyer_phone or (buyer.phone if buyer else None)
        resolved_email = buyer_email or (buyer.email if buyer else None)

        if source in (LeadSource.phone_click, LeadSource.zalo_click) and not resolved_name:
            resolved_name = "Khách ẩn danh"

        lead = Lead(
            listing_id=listing.id,
            seller_id=listing.seller_id,
            buyer_id=buyer.id if buyer else None,
            buyer_name=resolved_name,
            buyer_phone=resolved_phone,
            buyer_email=resolved_email,
            source=source,
            message=message,
            status=LeadStatus.new,
        )
        db.add(lead)
        db.flush()

        db.add(
            LeadStatusLog(
                lead_id=lead.id,
                from_status=None,
                to_status=LeadStatus.new,
                note="Lead mới",
            )
        )

        if increment_counter:
            self._increment_listing_counter(listing, source)

        db.commit()
        db.refresh(lead)
        return self.get_by_id(db, lead.id)  # type: ignore[return-value]

    def create_from_track(
        self,
        db: Session,
        listing: CarListing,
        event_type: str,
        buyer: User | None = None,
        buyer_name: str | None = None,
        buyer_phone: str | None = None,
        buyer_email: str | None = None,
        message: str | None = None,
    ) -> Lead | None:
        if event_type == ListingTrackEvent.view.value:
            listing.view_count = (listing.view_count or 0) + 1
            db.commit()
            db.refresh(listing)
            return None

        source = self._track_event_to_source(event_type)
        if not source:
            return None

        if event_type == ListingTrackEvent.phone_click.value:
            listing.phone_click_count = (listing.phone_click_count or 0) + 1
        elif event_type == ListingTrackEvent.zalo_click.value:
            listing.zalo_click_count = (listing.zalo_click_count or 0) + 1
        elif event_type == ListingTrackEvent.contact_submit.value:
            listing.contact_count = (listing.contact_count or 0) + 1

        should_create_lead = (
            buyer is not None
            or buyer_name
            or buyer_phone
            or buyer_email
            or message
            or event_type in (ListingTrackEvent.phone_click.value, ListingTrackEvent.zalo_click.value)
        )
        if not should_create_lead:
            db.commit()
            db.refresh(listing)
            return None

        lead = Lead(
            listing_id=listing.id,
            seller_id=listing.seller_id,
            buyer_id=buyer.id if buyer else None,
            buyer_name=buyer_name or (buyer.full_name if buyer else None) or "Khách ẩn danh",
            buyer_phone=buyer_phone or (buyer.phone if buyer else None),
            buyer_email=buyer_email or (buyer.email if buyer else None),
            source=source,
            message=message,
            status=LeadStatus.new,
        )
        db.add(lead)
        db.flush()
        db.add(
            LeadStatusLog(
                lead_id=lead.id,
                from_status=None,
                to_status=LeadStatus.new,
                note="Tự động từ tracking",
            )
        )
        db.commit()
        db.refresh(lead)
        return lead

    def get_by_id(self, db: Session, lead_id: int) -> Lead | None:
        return (
            db.query(Lead)
            .options(*self._listing_query_options())
            .filter(Lead.id == lead_id)
            .first()
        )

    def _apply_filters(self, query, params: LeadSearchParams):
        if params.seller_id is not None:
            query = query.filter(Lead.seller_id == params.seller_id)
        if params.status:
            query = query.filter(Lead.status == params.status)
        if params.listing_id:
            query = query.filter(Lead.listing_id == params.listing_id)
        if params.source:
            query = query.filter(Lead.source == params.source)
        if params.date_from:
            query = query.filter(Lead.created_at >= params.date_from)
        if params.date_to:
            query = query.filter(Lead.created_at <= params.date_to)
        return query

    def list_leads(self, db: Session, params: LeadSearchParams) -> tuple[list[Lead], int]:
        query = db.query(Lead).options(*self._listing_query_options())
        query = self._apply_filters(query, params)
        total = query.count()
        leads = (
            query.order_by(desc(Lead.created_at))
            .offset((params.page - 1) * params.limit)
            .limit(params.limit)
            .all()
        )
        return leads, total

    def update_lead(
        self,
        db: Session,
        lead: Lead,
        *,
        status: LeadStatus | None = None,
        note: str | None = None,
        changed_by: User | None = None,
        status_note: str | None = None,
    ) -> Lead:
        now = datetime.now(timezone.utc)
        if status and status != lead.status:
            db.add(
                LeadStatusLog(
                    lead_id=lead.id,
                    from_status=lead.status,
                    to_status=status,
                    note=status_note,
                    changed_by_id=changed_by.id if changed_by else None,
                )
            )
            lead.status = status
        if note is not None:
            lead.note = note
        lead.updated_at = now
        db.commit()
        return self.get_by_id(db, lead.id)  # type: ignore[return-value]

    def get_stats(self, db: Session, seller_id: int | None = None) -> dict:
        def base_query():
            q = db.query(Lead)
            if seller_id is not None:
                q = q.filter(Lead.seller_id == seller_id)
            return q

        total = base_query().count()
        new_count = base_query().filter(Lead.status == LeadStatus.new).count()
        contacted = base_query().filter(Lead.status == LeadStatus.contacted).count()
        sold = base_query().filter(Lead.status == LeadStatus.sold).count()
        conversion_rate = round((sold / total) * 100, 1) if total > 0 else 0.0

        return {
            "total": total,
            "new": new_count,
            "contacted": contacted,
            "sold": sold,
            "conversion_rate": conversion_rate,
        }

    def assert_seller_access(self, lead: Lead, user: User) -> None:
        from app.models.enums import UserRole

        if user.role == UserRole.admin:
            return
        if lead.seller_id != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không có quyền truy cập lead này")


lead_service = LeadService()
