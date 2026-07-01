import logging
import re
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models import CarListing, ListingPackage, Payment, User
from app.models.enums import ListingStatus, PackageType, PaymentStatus, PaymentType
from app.schemas import SePayWebhookPayload
from app.services.promotion_service import promotion_service
from app.services.subscription_service import subscription_service

logger = logging.getLogger(__name__)


class PaymentService:
    def _payment_code(self, payment_id: int) -> str:
        return f"ODR{payment_id:06d}"

    def _payment_type_for_package(self, package: ListingPackage) -> PaymentType:
        if package.package_type == PackageType.monthly:
            return PaymentType.subscription
        if package.package_type in (PackageType.boost, PackageType.featured, PackageType.home_pin):
            return PaymentType.boost
        return PaymentType.listing_fee

    def create_package_payment(
        self,
        db: Session,
        user: User,
        package: ListingPackage,
        listing: CarListing | None = None,
    ) -> Payment:
        if listing and listing.seller_id != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không có quyền")

        if package.price <= 0:
            if listing:
                promotion_service.apply_package_to_listing(db, listing, package)
            elif package.package_type == PackageType.monthly:
                subscription_service.activate_subscription(db, user.id, package)
            return None  # type: ignore

        payment = Payment(
            user_id=user.id,
            amount=package.price,
            payment_type=self._payment_type_for_package(package),
            reference_id=package.id,
            status=PaymentStatus.pending,
            metadata_={
                "package_id": package.id,
                "package_slug": package.slug,
                "listing_id": listing.id if listing else None,
            },
        )
        db.add(payment)
        db.flush()
        payment.payment_code = self._payment_code(payment.id)
        db.commit()
        db.refresh(payment)
        return payment

    def get_user_payments(self, db: Session, user_id: int, limit: int = 20) -> list[Payment]:
        return (
            db.query(Payment)
            .filter(Payment.user_id == user_id)
            .order_by(Payment.created_at.desc())
            .limit(limit)
            .all()
        )

    def can_submit_listing(self, db: Session, listing: CarListing) -> tuple[bool, str]:
        if not listing.package_id:
            return False, "Vui lòng chọn gói tin trước khi gửi duyệt"

        package = db.query(ListingPackage).filter(ListingPackage.id == listing.package_id).first()
        if not package:
            return False, "Gói tin không hợp lệ"

        if package.price == 0:
            return True, ""

        if not settings.payment_required:
            return True, ""

        if subscription_service.can_use_subscription_slot(db, listing.seller_id):
            return True, ""

        completed = (
            db.query(Payment)
            .filter(
                Payment.user_id == listing.seller_id,
                Payment.status == PaymentStatus.completed,
                Payment.reference_id == package.id,
            )
            .all()
        )
        for p in completed:
            meta = p.metadata_ or {}
            if meta.get("listing_id") == listing.id:
                return True, ""

        pending = (
            db.query(Payment)
            .filter(
                Payment.user_id == listing.seller_id,
                Payment.status == PaymentStatus.pending,
                Payment.reference_id == package.id,
            )
            .all()
        )
        for p in pending:
            meta = p.metadata_ or {}
            if meta.get("listing_id") == listing.id:
                return False, f"Cần thanh toán mã {p.payment_code} để gửi duyệt"

        return False, "Cần thanh toán gói tin trước khi gửi duyệt"

    def handle_sepay_webhook(self, db: Session, payload: SePayWebhookPayload) -> Payment | None:
        if payload.id:
            existing = db.query(Payment).filter(Payment.sepay_transaction_id == payload.id).first()
            if existing:
                return existing

        payment = None
        for text in (payload.content, payload.description, payload.referenceCode):
            payment = promotion_service.find_payment_by_code(db, text)
            if payment:
                break

        if not payment:
            logger.warning("No payment matched for SePay webhook")
            return None

        if payment.status == PaymentStatus.completed:
            return payment

        if payload.transferAmount and payload.transferAmount < payment.amount:
            logger.warning("Amount mismatch for payment %s", payment.id)
            return None

        payment.sepay_transaction_id = payload.id
        payment.status = PaymentStatus.completed
        payment.metadata_ = {
            **(payment.metadata_ or {}),
            "sepay_payload": payload.model_dump(),
        }
        db.commit()
        db.refresh(payment)

        promotion_service.fulfill_payment(db, payment)

        from app.services.admin_service import admin_service
        from app.models.enums import AdminActionType

        log_action = (
            AdminActionType.grant_subscription
            if payment.payment_type.value == "subscription"
            else AdminActionType.payment_completed
        )
        admin_service.log_action(
            db,
            None,
            log_action,
            "payment",
            payment.id,
            {
                "payment_code": payment.payment_code,
                "amount": payment.amount,
                "user_id": payment.user_id,
                "source": "sepay_webhook",
                "metadata": payment.metadata_,
            },
        )
        return payment


payment_service = PaymentService()
