import logging



from fastapi import APIRouter, Depends, HTTPException, Request, status

from sqlalchemy.orm import Session



from app.core.deps import get_current_user

from app.database import get_db

from app.models import ListingPackage, User

from app.models.enums import ListingStatus, PackageType

from app.schemas import (

    PackagePurchaseRequest,

    PackageResponse,

    PaymentDetailResponse,

    PaymentInitResponse,

    SellerQuotaResponse,

)

from app.services.payment_service import payment_service

from app.services.promotion_service import promotion_service

from app.services.quota_service import QuotaExceededError, quota_service

from app.services.subscription_service import subscription_service

from app.services.listing_service import listing_service



logger = logging.getLogger(__name__)



router = APIRouter(prefix="/payments", tags=["payments"])





@router.get("/packages", response_model=list[PackageResponse])

def list_packages(db: Session = Depends(get_db)):

    packages = (

        db.query(ListingPackage)

        .filter(ListingPackage.is_active.is_(True))

        .order_by(ListingPackage.price.asc())

        .all()

    )

    return [PackageResponse.model_validate(p) for p in packages]





@router.get("/packages/subscription", response_model=list[PackageResponse])

def list_subscription_packages(db: Session = Depends(get_db)):

    """Gói đăng ký tháng: Free, Basic, Salon Pro, Salon VIP."""

    packages = (

        db.query(ListingPackage)

        .filter(

            ListingPackage.is_active.is_(True),

            ListingPackage.package_type == PackageType.monthly,

        )

        .order_by(ListingPackage.price.asc())

        .all()

    )

    return [PackageResponse.model_validate(p) for p in packages]





@router.get("/packages/listing", response_model=list[PackageResponse])

def list_listing_packages(db: Session = Depends(get_db)):

    """Gói dùng khi đăng tin (tin thường)."""

    packages = (

        db.query(ListingPackage)

        .filter(

            ListingPackage.is_active.is_(True),

            ListingPackage.package_type == PackageType.per_listing,

        )

        .all()

    )

    return [PackageResponse.model_validate(p) for p in packages]





@router.get("/packages/promotion", response_model=list[PackageResponse])

def list_promotion_packages(db: Session = Depends(get_db)):

    """Gói nổi bật / đẩy tin / ghim trang chủ."""

    packages = (

        db.query(ListingPackage)

        .filter(

            ListingPackage.is_active.is_(True),

            ListingPackage.package_type.in_(

                [PackageType.featured, PackageType.boost, PackageType.home_pin]

            ),

        )

        .all()

    )

    return [PackageResponse.model_validate(p) for p in packages]





@router.post("/purchase", response_model=PaymentInitResponse)

def purchase_package(

    data: PackagePurchaseRequest,

    user: User = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    package = db.query(ListingPackage).filter(ListingPackage.slug == data.package_slug).first()

    if not package or not package.is_active:

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy gói")



    listing = None

    if data.listing_id:

        listing = listing_service.get_by_id(db, data.listing_id)

        if not listing or listing.seller_id != user.id:

            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin đăng")

        if package.package_type == PackageType.per_listing and listing.status not in (

            ListingStatus.draft,

            ListingStatus.rejected,

        ):

            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Gói tin thường chỉ áp dụng khi soạn tin")

        if package.package_type in (

            PackageType.featured,

            PackageType.boost,

            PackageType.home_pin,

        ) and listing.status != ListingStatus.published:

            raise HTTPException(

                status_code=status.HTTP_400_BAD_REQUEST,

                detail="Gói quảng cáo chỉ áp dụng khi tin đã được duyệt",

            )



    if package.package_type == PackageType.monthly:

        listing = None



    if package.package_type == PackageType.boost and data.use_boost_credit and listing:

        try:

            from app.schemas.package_features import merge_package_features



            features = merge_package_features(package.features)

            days = package.duration_days or features.boost_days or 3

            promotion_service.apply_boost_with_credit(db, listing, days=days)

            return PaymentInitResponse(

                payment_id=None,

                payment_code=None,

                amount=0,

                status="completed",

                package_slug=package.slug,

                package_name=package.name,

                listing_id=data.listing_id,

                message="Đã dùng 1 lượt đẩy tin từ gói đăng ký",

            )

        except QuotaExceededError as exc:

            raise HTTPException(

                status_code=status.HTTP_402_PAYMENT_REQUIRED,

                detail={"code": exc.code, "message": exc.message},

            ) from exc



    if package.price <= 0:

        payment_service.create_package_payment(db, user, package, listing)

        return PaymentInitResponse(

            payment_id=None,

            payment_code=None,

            amount=0,

            status="completed",

            package_slug=package.slug,

            package_name=package.name,

            listing_id=data.listing_id,

            message="Gói đã được kích hoạt",

        )



    payment = payment_service.create_package_payment(db, user, package, listing)

    if not payment:

        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Tạo thanh toán thất bại")



    if listing and package.package_type == PackageType.per_listing:

        listing.package_id = package.id

        db.commit()



    return PaymentInitResponse(

        payment_id=payment.id,

        payment_code=payment.payment_code,

        amount=payment.amount,

        status=payment.status.value,

        package_slug=package.slug,

        package_name=package.name,

        listing_id=data.listing_id,

        message=f"Chuyển khoản với nội dung: {payment.payment_code}",

    )





@router.get("/mine", response_model=list[PaymentDetailResponse])

def my_payments(user: User = Depends(get_current_user), db: Session = Depends(get_db)):

    payments = payment_service.get_user_payments(db, user.id)

    return [PaymentDetailResponse.from_orm_payment(p) for p in payments]





@router.get("/quota", response_model=SellerQuotaResponse)

def my_quota(user: User = Depends(get_current_user), db: Session = Depends(get_db)):

    snap = quota_service.get_quota_snapshot(db, user.id)

    sub = subscription_service.get_quota_info(db, user.id)

    payments = payment_service.get_user_payments(db, user.id, limit=10)

    return SellerQuotaResponse(

        quota=snap,

        subscription=sub,

        payments=[PaymentDetailResponse.from_orm_payment(p) for p in payments],

    )





@router.post("/webhooks/sepay")

async def sepay_webhook(request: Request, db: Session = Depends(get_db)):

    from app.config import settings

    from app.schemas import SePayWebhookPayload



    body = await request.json()

    logger.info("SePay webhook received: %s", body)



    if settings.sepay_webhook_secret:

        auth_header = request.headers.get("Authorization", "")

        if auth_header != f"Apikey {settings.sepay_webhook_secret}":

            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid webhook secret")



    payload = SePayWebhookPayload(**body)

    payment = payment_service.handle_sepay_webhook(db, payload)

    if not payment:

        return {"success": False, "message": "Payment not processed"}



    return {"success": True, "payment_id": payment.id}

