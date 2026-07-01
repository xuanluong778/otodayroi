from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.enums import (
    BodyType,
    BusinessLicenseStatus,
    CarCondition,
    CarOrigin,
    FuelType,
    LeadSource,
    LeadStatus,
    ListingSort,
    ListingStatus,
    ListingTrackEvent,
    MaintenanceHistoryStatus,
    PackageType,
    PaymentStatus,
    PaymentType,
    RegistrationStatus,
    SellerType,
    Transmission,
    TriStateStatus,
    UserRole,
)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=2, max_length=255)
    phone: str | None = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    phone: str | None
    role: UserRole
    is_active: bool
    created_at: datetime


class SellerProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_name: str | None
    address: str | None
    province: str | None
    description: str | None


class CarBrandResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    logo_url: str | None


class CarModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    brand_id: int
    name: str
    slug: str


class CarImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    sort_order: int
    is_primary: bool


class ListingCreate(BaseModel):
    brand_id: int
    model_id: int
    title: str = Field(min_length=5, max_length=255)
    description: str | None = None
    year: int = Field(ge=1990, le=2030)
    price: int = Field(gt=0)
    mileage: int | None = Field(default=None, ge=0)
    condition: CarCondition
    transmission: Transmission
    fuel_type: FuelType
    province: str = Field(min_length=2, max_length=100)
    color: str | None = None
    trim: str | None = Field(default=None, max_length=120)
    origin: CarOrigin | None = None
    body_type: BodyType | None = None
    seats: int | None = Field(default=None, ge=2, le=16)
    doors: int | None = Field(default=None, ge=2, le=6)
    district: str | None = Field(default=None, max_length=100)
    address_text: str | None = Field(default=None, max_length=500)
    registration_status: RegistrationStatus | None = None
    inspection_valid_until: date | None = None
    license_plate_area: str | None = Field(default=None, max_length=20)
    accident_history_status: TriStateStatus | None = None
    flooded_status: TriStateStatus | None = None
    maintenance_history_status: MaintenanceHistoryStatus | None = None
    meta_title: str | None = Field(default=None, max_length=255)
    meta_description: str | None = Field(default=None, max_length=500)
    canonical_url: str | None = Field(default=None, max_length=500)


class ListingUpdate(BaseModel):
    brand_id: int | None = None
    model_id: int | None = None
    title: str | None = Field(default=None, min_length=5, max_length=255)
    description: str | None = None
    year: int | None = Field(default=None, ge=1990, le=2030)
    price: int | None = Field(default=None, gt=0)
    mileage: int | None = Field(default=None, ge=0)
    condition: CarCondition | None = None
    transmission: Transmission | None = None
    fuel_type: FuelType | None = None
    province: str | None = None
    color: str | None = None
    trim: str | None = Field(default=None, max_length=120)
    origin: CarOrigin | None = None
    body_type: BodyType | None = None
    seats: int | None = Field(default=None, ge=2, le=16)
    doors: int | None = Field(default=None, ge=2, le=6)
    district: str | None = Field(default=None, max_length=100)
    address_text: str | None = Field(default=None, max_length=500)
    registration_status: RegistrationStatus | None = None
    inspection_valid_until: date | None = None
    license_plate_area: str | None = Field(default=None, max_length=20)
    accident_history_status: TriStateStatus | None = None
    flooded_status: TriStateStatus | None = None
    maintenance_history_status: MaintenanceHistoryStatus | None = None
    meta_title: str | None = Field(default=None, max_length=255)
    meta_description: str | None = Field(default=None, max_length=500)
    canonical_url: str | None = Field(default=None, max_length=500)


class SellerPublicResponse(BaseModel):
    seller_type: SellerType = SellerType.individual
    full_name: str
    phone: str | None
    zalo_phone: str | None = None
    company_name: str | None = None
    salon_id: int | None = None
    salon_slug: str | None = None
    salon_name: str | None = None
    is_verified_salon: bool = False


class ListingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    seller_id: int
    brand_id: int
    model_id: int
    title: str
    slug: str
    description: str | None
    year: int
    price: int
    mileage: int | None
    condition: CarCondition
    transmission: Transmission
    fuel_type: FuelType
    province: str
    color: str | None
    trim: str | None = None
    origin: CarOrigin | None = None
    body_type: BodyType | None = None
    seats: int | None = None
    doors: int | None = None
    district: str | None = None
    address_text: str | None = None
    registration_status: RegistrationStatus | None = None
    inspection_valid_until: date | None = None
    license_plate_area: str | None = None
    accident_history_status: TriStateStatus = TriStateStatus.unknown
    flooded_status: TriStateStatus = TriStateStatus.unknown
    maintenance_history_status: MaintenanceHistoryStatus = MaintenanceHistoryStatus.unknown
    salon_profile_id: int | None = None
    salon_id: int | None = None
    meta_title: str | None = None
    meta_description: str | None = None
    canonical_url: str | None = None
    view_count: int = 0
    contact_count: int = 0
    zalo_click_count: int = 0
    phone_click_count: int = 0
    favorite_count: int = 0
    status: ListingStatus
    rejection_reason: str | None
    package_id: int | None = None
    featured_until: datetime | None = None
    boost_until: datetime | None = None
    boosted_at: datetime | None = None
    is_featured: bool = False
    promotion_priority: int = 0
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime
    brand: CarBrandResponse | None = None
    model: CarModelResponse | None = None
    images: list[CarImageResponse] = []
    seller: SellerPublicResponse | None = None


class ListingReject(BaseModel):
    reason: str = Field(min_length=5)


class ListingSearchParams(BaseModel):
    q: str | None = None
    brand_id: int | None = None
    model_id: int | None = None
    year_min: int | None = None
    year_max: int | None = None
    price_min: int | None = None
    price_max: int | None = None
    province: str | None = None
    district: str | None = None
    condition: CarCondition | None = None
    transmission: Transmission | None = None
    fuel_type: FuelType | None = None
    origin: CarOrigin | None = None
    body_type: BodyType | None = None
    seats_min: int | None = Field(default=None, ge=2)
    mileage_min: int | None = Field(default=None, ge=0)
    mileage_max: int | None = Field(default=None, ge=0)
    accident_history_status: TriStateStatus | None = None
    flooded_status: TriStateStatus | None = None
    seller_type: SellerType | None = None
    featured_only: bool = False
    verified_only: bool = False
    sort: ListingSort = ListingSort.promotion
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=20, ge=1, le=50)


class ListingTrackRequest(BaseModel):
    event_type: ListingTrackEvent
    buyer_name: str | None = Field(default=None, max_length=255)
    buyer_phone: str | None = Field(default=None, max_length=20)
    buyer_email: EmailStr | None = None
    message: str | None = Field(default=None, max_length=2000)


class ListingTrackResponse(BaseModel):
    ok: bool = True
    listing_id: int
    event_type: ListingTrackEvent


class FavoriteCheckResponse(BaseModel):
    listing_id: int
    is_favorited: bool


class FavoriteListResult(BaseModel):
    items: list[ListingResponse]
    total: int


class CompareListingItem(BaseModel):
    id: int
    slug: str
    title: str
    price: int
    year: int
    mileage: int | None
    transmission: Transmission
    fuel_type: FuelType
    body_type: BodyType | None
    province: str
    primary_image: str | None
    seller: SellerPublicResponse | None
    brand_name: str | None = None
    model_name: str | None = None


class CompareListResult(BaseModel):
    items: list[CompareListingItem]


class LeadListingSummary(BaseModel):
    id: int
    title: str
    slug: str
    price: int
    year: int
    province: str
    primary_image: str | None = None
    brand_name: str | None = None
    model_name: str | None = None


class LeadStatusLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    from_status: LeadStatus | None
    to_status: LeadStatus
    note: str | None
    changed_by_id: int | None
    created_at: datetime


class LeadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    listing_id: int
    seller_id: int
    buyer_id: int | None
    buyer_name: str | None
    buyer_phone: str | None
    buyer_email: str | None
    source: LeadSource
    message: str | None
    status: LeadStatus
    note: str | None
    created_at: datetime
    updated_at: datetime
    listing: LeadListingSummary | None = None
    status_logs: list[LeadStatusLogResponse] = Field(default_factory=list)


class LeadCreatePublic(BaseModel):
    buyer_name: str = Field(min_length=2, max_length=255)
    buyer_phone: str = Field(min_length=8, max_length=20)
    buyer_email: EmailStr | None = None
    message: str | None = Field(default=None, max_length=2000)


class LeadUpdate(BaseModel):
    status: LeadStatus | None = None
    note: str | None = Field(default=None, max_length=5000)
    status_note: str | None = Field(default=None, max_length=500)


class LeadListResult(BaseModel):
    items: list[LeadResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class LeadStatsResponse(BaseModel):
    total: int
    new: int
    contacted: int
    sold: int
    conversion_rate: float


class SellerDashboardStats(BaseModel):
    total_listings: int
    active_listings: int
    pending_listings: int
    published_listings: int
    expired_or_expiring: int
    total_views: int
    total_phone_clicks: int
    total_zalo_clicks: int
    total_contacts: int
    total_engagement: int
    new_leads: int


class SellerPackageStatus(BaseModel):
    tier: str = "free"
    has_subscription: bool
    package_name: str | None = None
    package_slug: str | None = None
    remaining_listings: int | None = None
    max_listings: int | None = None
    used_listings: int | None = None
    days_remaining: int | None = None
    ends_at: datetime | None = None
    boost_credits_remaining: int = 0
    monthly_boost_credits: int = 0
    max_images_per_listing: int = 8
    can_use_lead_crm: bool = False
    can_create_salon_page: bool = False
    can_show_verified_badge: bool = False
    has_basic_stats: bool = False
    has_advanced_lead_reports: bool = False
    promotion_priority_level: int = 0
    features: dict | None = None


class SellerListingSummary(BaseModel):
    id: int
    title: str
    slug: str
    price: int
    status: ListingStatus
    primary_image: str | None = None
    view_count: int = 0
    phone_click_count: int = 0
    zalo_click_count: int = 0
    contact_count: int = 0
    total_contacts: int = 0
    is_featured: bool = False
    is_boosted: bool = False
    package_name: str | None = None
    expires_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class ListingQualityWarning(BaseModel):
    listing_id: int
    listing_title: str
    warning_type: str
    message: str
    severity: str


class SellerDashboardOverview(BaseModel):
    stats: SellerDashboardStats
    package_status: SellerPackageStatus
    recent_listings: list[SellerListingSummary]
    recent_leads: list[LeadResponse]
    quality_warnings: list[ListingQualityWarning]


class ListingSearchResult(BaseModel):
    items: list[ListingResponse]
    total: int
    page: int
    limit: int
    page_size: int
    total_pages: int
    filters_applied: dict = Field(default_factory=dict)
    facets: dict = Field(default_factory=dict)


class PackageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    package_type: PackageType
    price: int
    duration_days: int | None
    max_listings: int | None
    description: str | None
    features: dict | None = None
    is_active: bool = True


class PackagePurchaseRequest(BaseModel):
    package_slug: str
    listing_id: int | None = None
    use_boost_credit: bool = False


class AdminGrantSubscriptionRequest(BaseModel):
    package_slug: str
    duration_days: int | None = None


class PaymentInitResponse(BaseModel):
    payment_id: int | None = None
    payment_code: str | None = None
    amount: int
    status: str
    package_slug: str
    package_name: str
    message: str
    listing_id: int | None = None


class SellerQuotaResponse(BaseModel):
    quota: dict
    subscription: dict | None = None
    payments: list["PaymentDetailResponse"] = []


class PaymentDetailResponse(BaseModel):
    id: int
    amount: int
    currency: str
    payment_type: PaymentType
    payment_code: str | None
    status: PaymentStatus
    metadata: dict | None = None
    created_at: datetime

    @classmethod
    def from_orm_payment(cls, payment) -> "PaymentDetailResponse":
        return cls(
            id=payment.id,
            amount=payment.amount,
            currency=payment.currency,
            payment_type=payment.payment_type,
            payment_code=payment.payment_code,
            status=payment.status,
            metadata=payment.metadata_,
            created_at=payment.created_at,
        )


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    amount: int
    currency: str
    payment_type: PaymentType
    reference_id: int | None
    status: PaymentStatus
    created_at: datetime


class SePayWebhookPayload(BaseModel):
    id: str | None = None
    gateway: str | None = None
    transactionDate: str | None = None
    accountNumber: str | None = None
    transferAmount: int | None = None
    content: str | None = None
    referenceCode: str | None = None
    description: str | None = None


class AdminDashboardResponse(BaseModel):
    total_users: int
    total_sellers: int
    total_listings: int
    pending_listings: int
    published_listings: int
    rejected_listings: int


class AdminUserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    phone: str | None
    role: UserRole
    is_active: bool
    listing_count: int
    created_at: datetime


class AdminUserListResult(BaseModel):
    items: list[AdminUserResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class AdminUserStatusUpdate(BaseModel):
    is_active: bool


class AdminUserRoleUpdate(BaseModel):
    role: UserRole


class AdminListingResponse(ListingResponse):
    quality_score: int = 0
    quality_warnings: list[ListingQualityWarning] = Field(default_factory=list)
    suspected_duplicate: bool = False
    duplicate_of_id: int | None = None
    primary_image: str | None = None
    seller_email: str | None = None


class AdminListingSearchResult(BaseModel):
    items: list[AdminListingResponse]
    total: int
    page: int
    limit: int
    page_size: int
    total_pages: int


class ListingModerationLogResponse(BaseModel):
    id: int
    admin_id: int | None
    admin_name: str | None
    action: str
    details: dict | None
    created_at: datetime


class AdminListingSearchParams(BaseModel):
    q: str | None = None
    status: ListingStatus | None = None
    brand_id: int | None = None
    price_min: int | None = None
    price_max: int | None = None
    province: str | None = None
    seller_id: int | None = None
    quality_score_min: int | None = Field(default=None, ge=0, le=100)
    quality_score_max: int | None = Field(default=None, ge=0, le=100)
    has_images: bool | None = None
    suspected_duplicate: bool | None = None
    created_from: datetime | None = None
    created_to: datetime | None = None
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=20, ge=1, le=50)


class AdminLogSearchParams(BaseModel):
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=30, ge=1, le=100)
    target_type: str | None = None
    target_id: int | None = None
    action: str | None = None


class AdminLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    admin_id: int | None
    action: str
    target_type: str
    target_id: int
    details: dict | None
    created_at: datetime
    admin_name: str | None = None


class AdminLogListResult(BaseModel):
    items: list[AdminLogResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class SalonPublicResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    logo_url: str | None = None
    cover_url: str | None = None
    phone: str | None = None
    zalo_phone: str | None = None
    address: str | None = None
    province: str | None = None
    district: str | None = None
    description: str | None = None
    is_verified: bool = False
    verified_at: datetime | None = None
    listing_count: int = 0


class SalonResponse(SalonPublicResponse):
    owner_user_id: int
    business_license_status: BusinessLicenseStatus
    created_at: datetime
    updated_at: datetime
    owner_name: str | None = None
    owner_email: str | None = None


class SalonUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    phone: str | None = Field(default=None, max_length=20)
    zalo_phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=500)
    province: str | None = Field(default=None, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    description: str | None = None
    logo_url: str | None = Field(default=None, max_length=500)
    cover_url: str | None = Field(default=None, max_length=500)


class SalonReject(BaseModel):
    reason: str | None = Field(default=None, max_length=500)


class SalonListingsSearchParams(BaseModel):
    q: str | None = None
    brand_id: int | None = None
    price_min: int | None = None
    price_max: int | None = None
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=20, ge=1, le=50)


class SalonListResult(BaseModel):
    items: list[SalonResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class SeoBreadcrumbItem(BaseModel):
    name: str
    path: str


class SeoRelatedLink(BaseModel):
    label: str
    href: str


class SeoFaqItem(BaseModel):
    question: str
    answer: str


class SeoLandingResponse(BaseModel):
    page_type: str
    slug: str
    filters: dict = Field(default_factory=dict)
    title: str
    h1: str
    meta_title: str
    meta_description: str
    intro_text: str
    listings: list[ListingResponse]
    total: int
    related_links: list[SeoRelatedLink]
    breadcrumb: list[SeoBreadcrumbItem]
    canonical_url: str
    should_index: bool
    faq: list[SeoFaqItem] = Field(default_factory=list)


class SitemapUrlEntry(BaseModel):
    path: str
    lastmod: str | None = None
    changefreq: str | None = None
    priority: str | None = None


class SitemapIndexEntry(BaseModel):
    file: str
    lastmod: str | None = None


class SitemapIndexResponse(BaseModel):
    sitemaps: list[SitemapIndexEntry]


class SitemapUrlsResponse(BaseModel):
    urls: list[SitemapUrlEntry]
    total_pages: int | None = None


class AiListingContext(BaseModel):
    brand_name: str | None = None
    model_name: str | None = None
    trim: str | None = None
    year: int | None = None
    price: int | None = None
    mileage: int | None = None
    province: str | None = None
    fuel_type: FuelType | None = None
    transmission: Transmission | None = None
    body_type: BodyType | None = None
    condition: CarCondition | None = None
    color: str | None = None
    description: str | None = None
    seller_highlights: str | None = None
    registration_status: RegistrationStatus | None = None
    maintenance_history_status: MaintenanceHistoryStatus | None = None
    accident_history_status: TriStateStatus | None = None
    flooded_status: TriStateStatus | None = None
    image_count: int = Field(default=0, ge=0)
    contact_phone: str | None = None


class AiGenerateDescriptionResponse(BaseModel):
    suggested_title: str
    description: str
    highlights: list[str]
    suggestions: list[str]


class AiQualityChecklistItem(BaseModel):
    key: str
    label: str
    passed: bool
    points: int
    max_points: int
    hint: str | None = None


class AiQualityScoreResponse(BaseModel):
    score: int
    grade: str
    grade_label: str
    checklist: list[AiQualityChecklistItem]
    missing_summary: list[str]


class CarAdvisorRequest(BaseModel):
    message: str = Field(min_length=3, max_length=1000)
    budget_min: int | None = Field(default=None, ge=0)
    budget_max: int | None = Field(default=None, ge=0)
    province: str | None = Field(default=None, max_length=100)
    seats: int | None = Field(default=None, ge=2, le=16)
    body_type: BodyType | None = None
    fuel_type: FuelType | None = None
    usage_need: str | None = Field(default=None, max_length=200)


class CarAdvisorListingItem(BaseModel):
    listing: ListingResponse
    reason: str


class CarAdvisorResponse(BaseModel):
    summary: str
    disclaimer: str
    filters_understood: dict = Field(default_factory=dict)
    filter_labels: list[str] = Field(default_factory=list)
    total_matched: int = 0
    recommendations: list[CarAdvisorListingItem] = Field(default_factory=list)
    expand_suggestions: list[str] = Field(default_factory=list)
    used_ai: bool = False
