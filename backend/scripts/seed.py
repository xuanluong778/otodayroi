"""Seed initial data: admin user, car brands/models, listing packages."""

from slugify import slugify

from app.core.security import get_password_hash
from app.database import SessionLocal
from app.models import CarBrand, CarModel, ListingPackage, SellerProfile, User
from app.models.enums import PackageType, UserRole
from app.schemas.package_features import TIER_PRESETS

BRANDS_MODELS = {
    "Toyota": ["Vios", "Camry", "Fortuner", "Corolla Cross", "Innova"],
    "Honda": ["City", "Civic", "CR-V", "HR-V", "Accord"],
    "Hyundai": ["Accent", "Elantra", "Tucson", "Santa Fe", "Creta"],
    "Kia": ["Morning", "Seltos", "Sportage", "K3", "Carnival"],
    "Mazda": ["Mazda2", "Mazda3", "CX-5", "CX-8", "Mazda6"],
    "VinFast": ["VF3", "VF5", "VF6", "VF7", "VF8", "VF9"],
    "Mercedes-Benz": ["C-Class", "E-Class", "GLC", "GLE", "S-Class"],
    "BMW": ["3 Series", "5 Series", "X3", "X5", "X7"],
}

PACKAGES = [
    {
        "name": "Gói Free",
        "slug": "goi-free",
        "package_type": PackageType.monthly,
        "price": 0,
        "duration_days": 30,
        "max_listings": 2,
        "description": "Đăng tối đa 2 tin, duyệt thường, không CRM salon",
        "features": TIER_PRESETS["free"].to_dict(),
    },
    {
        "name": "Basic Seller",
        "slug": "goi-basic-seller",
        "package_type": PackageType.monthly,
        "price": 299000,
        "duration_days": 30,
        "max_listings": 10,
        "description": "10 tin/tháng, thống kê cơ bản, 12 ảnh/tin",
        "features": TIER_PRESETS["basic_seller"].to_dict(),
    },
    {
        "name": "Salon Pro",
        "slug": "goi-salon-pro",
        "package_type": PackageType.monthly,
        "price": 999000,
        "duration_days": 30,
        "max_listings": 30,
        "description": "30 tin/tháng, trang salon, CRM lead, 2 lượt đẩy tin/tháng",
        "features": TIER_PRESETS["salon_pro"].to_dict(),
    },
    {
        "name": "Salon VIP",
        "slug": "goi-salon-vip",
        "package_type": PackageType.monthly,
        "price": 1999000,
        "duration_days": 30,
        "max_listings": 60,
        "description": "60 tin/tháng, badge xác minh, ưu tiên hiển thị, báo cáo lead nâng cao",
        "features": TIER_PRESETS["salon_vip"].to_dict(),
    },
    {
        "name": "Gói salon tháng",
        "slug": "goi-salon-thang",
        "package_type": PackageType.monthly,
        "price": 999000,
        "duration_days": 30,
        "max_listings": 30,
        "description": "Alias Salon Pro — tương thích gói cũ",
        "features": TIER_PRESETS["salon_pro"].to_dict(),
    },
    {
        "name": "Tin thường",
        "slug": "tin-thuong",
        "package_type": PackageType.per_listing,
        "price": 99000,
        "duration_days": 30,
        "max_listings": 1,
        "description": "Đăng tin cơ bản, hiển thị 30 ngày",
        "features": {"kind": "per_listing"},
    },
    {
        "name": "Tin nổi bật",
        "slug": "tin-noi-bat",
        "package_type": PackageType.featured,
        "price": 199000,
        "duration_days": 14,
        "max_listings": None,
        "description": "Tin nổi bật trên trang chủ và danh sách, 14 ngày",
        "features": {"kind": "featured", "featured_days": 14},
    },
    {
        "name": "Đẩy tin 3 ngày",
        "slug": "day-tin-3-ngay",
        "package_type": PackageType.boost,
        "price": 149000,
        "duration_days": 3,
        "max_listings": None,
        "description": "Đẩy tin lên đầu danh sách trong 3 ngày",
        "features": {"kind": "boost", "boost_days": 3},
    },
    {
        "name": "Đẩy tin 7 ngày",
        "slug": "day-tin-7-ngay",
        "package_type": PackageType.boost,
        "price": 249000,
        "duration_days": 7,
        "max_listings": None,
        "description": "Đẩy tin lên đầu danh sách trong 7 ngày",
        "features": {"kind": "boost", "boost_days": 7},
    },
    {
        "name": "Ghim trang chủ",
        "slug": "ghim-trang-chu",
        "package_type": PackageType.home_pin,
        "price": 399000,
        "duration_days": 7,
        "max_listings": None,
        "description": "Ghim tin trên trang chủ và nổi bật 7 ngày",
        "features": {"kind": "home_pin", "home_pin_days": 7},
    },
]

VIETNAM_PROVINCES = [
    "Hà Nội", "TP. Hồ Chí Minh", "Đà Nẵng", "Hải Phòng", "Cần Thơ",
    "Bình Dương", "Đồng Nai", "Khánh Hòa", "Lâm Đồng", "Quảng Ninh",
]


def seed():
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == "admin@otodayroi.com").first():
            admin = User(
                email="admin@otodayroi.com",
                password_hash=get_password_hash("admin123"),
                full_name="Admin",
                role=UserRole.admin,
            )
            db.add(admin)
            db.flush()
            db.add(SellerProfile(user_id=admin.id, company_name="Otodayroi Admin"))
            print("Created admin: admin@otodayroi.com / admin123")

        for brand_name, models in BRANDS_MODELS.items():
            brand_slug = slugify(brand_name)
            brand = db.query(CarBrand).filter(CarBrand.slug == brand_slug).first()
            if not brand:
                brand = CarBrand(name=brand_name, slug=brand_slug)
                db.add(brand)
                db.flush()
                print(f"Created brand: {brand_name}")

            for model_name in models:
                model_slug = slugify(model_name)
                exists = (
                    db.query(CarModel)
                    .filter(CarModel.brand_id == brand.id, CarModel.slug == model_slug)
                    .first()
                )
                if not exists:
                    db.add(CarModel(brand_id=brand.id, name=model_name, slug=model_slug))

        for pkg_data in PACKAGES:
            existing = db.query(ListingPackage).filter(ListingPackage.slug == pkg_data["slug"]).first()
            if existing:
                for key, value in pkg_data.items():
                    setattr(existing, key, value)
                print(f"Updated package: {pkg_data['slug']}")
            else:
                db.add(ListingPackage(**pkg_data))
                print(f"Created package: {pkg_data['slug']}")

        db.commit()
        print("Seed completed.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
