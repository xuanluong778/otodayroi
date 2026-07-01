import enum


class UserRole(str, enum.Enum):
    buyer = "buyer"
    seller = "seller"
    admin = "admin"


class ListingStatus(str, enum.Enum):
    draft = "draft"
    pending_review = "pending_review"
    published = "published"
    rejected = "rejected"
    changes_requested = "changes_requested"
    hidden = "hidden"
    expired = "expired"


class AdminActionType(str, enum.Enum):
    approve_listing = "approve_listing"
    reject_listing = "reject_listing"
    request_changes_listing = "request_changes_listing"
    hide_listing = "hide_listing"
    lock_user = "lock_user"
    unlock_user = "unlock_user"
    change_role = "change_role"
    grant_subscription = "grant_subscription"
    payment_completed = "payment_completed"


class CarCondition(str, enum.Enum):
    new = "new"
    used = "used"


class Transmission(str, enum.Enum):
    manual = "manual"
    automatic = "automatic"
    cvt = "cvt"
    dct = "dct"


class FuelType(str, enum.Enum):
    gasoline = "gasoline"
    diesel = "diesel"
    electric = "electric"
    hybrid = "hybrid"
    plugin_hybrid = "plugin_hybrid"


class CarOrigin(str, enum.Enum):
    domestic = "domestic"
    imported = "imported"


class BodyType(str, enum.Enum):
    sedan = "sedan"
    suv = "suv"
    hatchback = "hatchback"
    pickup = "pickup"
    mpv = "mpv"
    coupe = "coupe"
    van = "van"
    truck = "truck"


class TriStateStatus(str, enum.Enum):
    unknown = "unknown"
    no = "no"
    yes = "yes"


class MaintenanceHistoryStatus(str, enum.Enum):
    unknown = "unknown"
    available = "available"
    not_available = "not_available"


class RegistrationStatus(str, enum.Enum):
    valid = "valid"
    expired = "expired"
    pending = "pending"
    not_registered = "not_registered"


class SellerType(str, enum.Enum):
    individual = "individual"
    salon = "salon"


class BusinessLicenseStatus(str, enum.Enum):
    unverified = "unverified"
    pending = "pending"
    verified = "verified"
    rejected = "rejected"


class ListingSort(str, enum.Enum):
    promotion = "promotion"
    newest = "newest"
    price_asc = "price_asc"
    price_desc = "price_desc"
    year_desc = "year_desc"
    mileage_asc = "mileage_asc"


class ListingTrackEvent(str, enum.Enum):
    view = "view"
    phone_click = "phone_click"
    zalo_click = "zalo_click"
    contact_submit = "contact_submit"


class LeadSource(str, enum.Enum):
    phone_click = "phone_click"
    zalo_click = "zalo_click"
    contact_form = "contact_form"
    chat = "chat"
    other = "other"


class LeadStatus(str, enum.Enum):
    new = "new"
    contacted = "contacted"
    negotiating = "negotiating"
    appointment = "appointment"
    sold = "sold"
    lost = "lost"


class PackageType(str, enum.Enum):
    per_listing = "per_listing"
    featured = "featured"
    boost = "boost"
    monthly = "monthly"
    home_pin = "home_pin"


class SubscriptionStatus(str, enum.Enum):
    active = "active"
    expired = "expired"
    cancelled = "cancelled"


class PaymentType(str, enum.Enum):
    listing_fee = "listing_fee"
    subscription = "subscription"
    boost = "boost"


class PaymentStatus(str, enum.Enum):
    pending = "pending"
    completed = "completed"
    failed = "failed"
    refunded = "refunded"
