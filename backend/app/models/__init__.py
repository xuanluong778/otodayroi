from datetime import date, datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.enums import (
    AdminActionType,
    BodyType,
    BusinessLicenseStatus,
    CarCondition,
    CarOrigin,
    FuelType,
    LeadSource,
    LeadStatus,
    ListingStatus,
    MaintenanceHistoryStatus,
    PackageType,
    PaymentStatus,
    PaymentType,
    RegistrationStatus,
    SellerType,
    SubscriptionStatus,
    Transmission,
    TriStateStatus,
    UserRole,
)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20))
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.seller, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    seller_profile: Mapped["SellerProfile | None"] = relationship(back_populates="user", uselist=False)
    salon: Mapped["Salon | None"] = relationship(back_populates="owner", uselist=False)
    listings: Mapped[list["CarListing"]] = relationship(back_populates="seller")
    subscriptions: Mapped[list["Subscription"]] = relationship(back_populates="user")
    payments: Mapped[list["Payment"]] = relationship(back_populates="user")
    favorites: Mapped[list["FavoriteListing"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    seller_leads: Mapped[list["Lead"]] = relationship(
        back_populates="seller", foreign_keys="Lead.seller_id"
    )
    buyer_leads: Mapped[list["Lead"]] = relationship(
        back_populates="buyer", foreign_keys="Lead.buyer_id"
    )


class SellerProfile(Base):
    __tablename__ = "seller_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    company_name: Mapped[str | None] = mapped_column(String(255))
    address: Mapped[str | None] = mapped_column(String(500))
    province: Mapped[str | None] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(Text)
    seller_type: Mapped[SellerType] = mapped_column(
        Enum(SellerType), default=SellerType.individual, nullable=False
    )
    zalo_phone: Mapped[str | None] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    user: Mapped["User"] = relationship(back_populates="seller_profile")


class Salon(Base):
    __tablename__ = "salons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    owner_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(300), unique=True, nullable=False, index=True)
    logo_url: Mapped[str | None] = mapped_column(String(500))
    cover_url: Mapped[str | None] = mapped_column(String(500))
    phone: Mapped[str | None] = mapped_column(String(20))
    zalo_phone: Mapped[str | None] = mapped_column(String(20))
    address: Mapped[str | None] = mapped_column(String(500))
    province: Mapped[str | None] = mapped_column(String(100), index=True)
    district: Mapped[str | None] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(Text)
    business_license_status: Mapped[BusinessLicenseStatus] = mapped_column(
        Enum(BusinessLicenseStatus),
        default=BusinessLicenseStatus.unverified,
        nullable=False,
        index=True,
    )
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    owner: Mapped["User"] = relationship(back_populates="salon")
    listings: Mapped[list["CarListing"]] = relationship(back_populates="salon")


class CarBrand(Base):
    __tablename__ = "car_brands"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    logo_url: Mapped[str | None] = mapped_column(String(500))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    models: Mapped[list["CarModel"]] = relationship(back_populates="brand")


class CarModel(Base):
    __tablename__ = "car_models"
    __table_args__ = (UniqueConstraint("brand_id", "slug", name="uq_car_models_brand_slug"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    brand_id: Mapped[int] = mapped_column(ForeignKey("car_brands.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    brand: Mapped["CarBrand"] = relationship(back_populates="models")
    listings: Mapped[list["CarListing"]] = relationship(back_populates="model")


class CarListing(Base):
    __tablename__ = "car_listings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    brand_id: Mapped[int] = mapped_column(ForeignKey("car_brands.id"), nullable=False, index=True)
    model_id: Mapped[int] = mapped_column(ForeignKey("car_models.id"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(300), unique=True, nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text)
    year: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    price: Mapped[int] = mapped_column(BigInteger, nullable=False, index=True)
    mileage: Mapped[int | None] = mapped_column(Integer)
    condition: Mapped[CarCondition] = mapped_column(Enum(CarCondition), nullable=False, index=True)
    transmission: Mapped[Transmission] = mapped_column(Enum(Transmission), nullable=False, index=True)
    fuel_type: Mapped[FuelType] = mapped_column(Enum(FuelType), nullable=False, index=True)
    province: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    color: Mapped[str | None] = mapped_column(String(50))
    trim: Mapped[str | None] = mapped_column(String(120))
    origin: Mapped[CarOrigin | None] = mapped_column(Enum(CarOrigin), nullable=True, index=True)
    body_type: Mapped[BodyType | None] = mapped_column(Enum(BodyType), nullable=True, index=True)
    seats: Mapped[int | None] = mapped_column(Integer)
    doors: Mapped[int | None] = mapped_column(Integer)
    district: Mapped[str | None] = mapped_column(String(100), index=True)
    address_text: Mapped[str | None] = mapped_column(String(500))
    registration_status: Mapped[RegistrationStatus | None] = mapped_column(
        Enum(RegistrationStatus), nullable=True
    )
    inspection_valid_until: Mapped[date | None] = mapped_column(Date)
    license_plate_area: Mapped[str | None] = mapped_column(String(20))
    accident_history_status: Mapped[TriStateStatus] = mapped_column(
        Enum(TriStateStatus), default=TriStateStatus.unknown, nullable=False
    )
    flooded_status: Mapped[TriStateStatus] = mapped_column(
        Enum(TriStateStatus), default=TriStateStatus.unknown, nullable=False
    )
    maintenance_history_status: Mapped[MaintenanceHistoryStatus] = mapped_column(
        Enum(MaintenanceHistoryStatus),
        default=MaintenanceHistoryStatus.unknown,
        nullable=False,
    )
    salon_profile_id: Mapped[int | None] = mapped_column(
        ForeignKey("seller_profiles.id", ondelete="SET NULL"), nullable=True, index=True
    )
    salon_id: Mapped[int | None] = mapped_column(
        ForeignKey("salons.id", ondelete="SET NULL"), nullable=True, index=True
    )
    meta_title: Mapped[str | None] = mapped_column(String(255))
    meta_description: Mapped[str | None] = mapped_column(String(500))
    canonical_url: Mapped[str | None] = mapped_column(String(500))
    view_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    contact_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    zalo_click_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    phone_click_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    favorite_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    status: Mapped[ListingStatus] = mapped_column(
        Enum(ListingStatus), default=ListingStatus.draft, nullable=False, index=True
    )
    rejection_reason: Mapped[str | None] = mapped_column(Text)
    package_id: Mapped[int | None] = mapped_column(ForeignKey("listing_packages.id"), nullable=True, index=True)
    featured_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    boost_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    boosted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    home_pinned_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    seller: Mapped["User"] = relationship(back_populates="listings")
    salon_profile: Mapped["SellerProfile | None"] = relationship(foreign_keys=[salon_profile_id])
    salon: Mapped["Salon | None"] = relationship(back_populates="listings")
    brand: Mapped["CarBrand"] = relationship()
    model: Mapped["CarModel"] = relationship(back_populates="listings")
    images: Mapped[list["CarImage"]] = relationship(back_populates="listing", cascade="all, delete-orphan")
    favorited_by: Mapped[list["FavoriteListing"]] = relationship(back_populates="listing", cascade="all, delete-orphan")
    leads: Mapped[list["Lead"]] = relationship(back_populates="listing", cascade="all, delete-orphan")


class FavoriteListing(Base):
    __tablename__ = "favorite_listings"
    __table_args__ = (UniqueConstraint("user_id", "listing_id", name="uq_favorite_user_listing"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_id: Mapped[int] = mapped_column(
        ForeignKey("car_listings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship(back_populates="favorites")
    listing: Mapped["CarListing"] = relationship(back_populates="favorited_by")


class Lead(Base):
    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("car_listings.id", ondelete="CASCADE"), nullable=False, index=True)
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    buyer_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    buyer_name: Mapped[str | None] = mapped_column(String(255))
    buyer_phone: Mapped[str | None] = mapped_column(String(20))
    buyer_email: Mapped[str | None] = mapped_column(String(255))
    source: Mapped[LeadSource] = mapped_column(Enum(LeadSource), nullable=False, index=True)
    message: Mapped[str | None] = mapped_column(Text)
    status: Mapped[LeadStatus] = mapped_column(Enum(LeadStatus), default=LeadStatus.new, nullable=False, index=True)
    note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    listing: Mapped["CarListing"] = relationship(back_populates="leads")
    seller: Mapped["User"] = relationship(back_populates="seller_leads", foreign_keys=[seller_id])
    buyer: Mapped["User | None"] = relationship(back_populates="buyer_leads", foreign_keys=[buyer_id])
    status_logs: Mapped[list["LeadStatusLog"]] = relationship(
        back_populates="lead", cascade="all, delete-orphan", order_by="LeadStatusLog.created_at"
    )


class LeadStatusLog(Base):
    __tablename__ = "lead_status_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status: Mapped[LeadStatus | None] = mapped_column(Enum(LeadStatus), nullable=True)
    to_status: Mapped[LeadStatus] = mapped_column(Enum(LeadStatus), nullable=False)
    note: Mapped[str | None] = mapped_column(Text)
    changed_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    lead: Mapped["Lead"] = relationship(back_populates="status_logs")
    changed_by: Mapped["User | None"] = relationship()


class CarImage(Base):
    __tablename__ = "car_images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    listing_id: Mapped[int] = mapped_column(
        ForeignKey("car_listings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    listing: Mapped["CarListing"] = relationship(back_populates="images")


class ListingPackage(Base):
    __tablename__ = "listing_packages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    package_type: Mapped[PackageType] = mapped_column(Enum(PackageType), nullable=False)
    price: Mapped[int] = mapped_column(BigInteger, nullable=False)
    duration_days: Mapped[int | None] = mapped_column(Integer)
    max_listings: Mapped[int | None] = mapped_column(Integer)
    description: Mapped[str | None] = mapped_column(Text)
    features: Mapped[dict | None] = mapped_column(JSONB)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    package_id: Mapped[int] = mapped_column(ForeignKey("listing_packages.id"), nullable=False)
    status: Mapped[SubscriptionStatus] = mapped_column(
        Enum(SubscriptionStatus), default=SubscriptionStatus.active, nullable=False
    )
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    boost_credits_used: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship(back_populates="subscriptions")
    package: Mapped["ListingPackage"] = relationship()


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="VND", nullable=False)
    payment_type: Mapped[PaymentType] = mapped_column(Enum(PaymentType), nullable=False)
    reference_id: Mapped[int | None] = mapped_column(Integer)
    payment_code: Mapped[str | None] = mapped_column(String(32), unique=True, index=True)
    sepay_transaction_id: Mapped[str | None] = mapped_column(String(100), unique=True)
    status: Mapped[PaymentStatus] = mapped_column(Enum(PaymentStatus), default=PaymentStatus.pending, nullable=False)
    metadata_: Mapped[dict | None] = mapped_column("metadata", JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    user: Mapped["User"] = relationship(back_populates="payments")


class AdminLog(Base):
    __tablename__ = "admin_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    admin_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action: Mapped[AdminActionType] = mapped_column(Enum(AdminActionType), nullable=False, index=True)
    target_type: Mapped[str] = mapped_column(String(50), nullable=False)
    target_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    details: Mapped[dict | None] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)

    admin: Mapped["User | None"] = relationship()
