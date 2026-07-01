import type { Metadata } from "next";
import type { CarListing } from "@/lib/types";
import { formatPrice, getListingImage } from "@/lib/listingUtils";
import { absoluteUrl } from "@/lib/site";
import { PROVINCE_SEO_SLUGS, seoBrandModelPath, seoBrandPath, seoProvincePath } from "@/lib/seoLanding";

export { getSiteUrl as SITE_URL, absoluteUrl } from "@/lib/site";

export const ORIGIN_LABELS: Record<NonNullable<CarListing["origin"]>, string> = {
  domestic: "Trong nước",
  imported: "Nhập khẩu",
};

export const REGISTRATION_LABELS: Record<NonNullable<CarListing["registration_status"]>, string> = {
  valid: "Giấy tờ hợp lệ",
  expired: "Hết hạn đăng kiểm",
  pending: "Đang làm thủ tục",
  not_registered: "Chưa sang tên",
};

export const MAINTENANCE_LABELS: Record<NonNullable<CarListing["maintenance_history_status"]>, string> = {
  unknown: "Chưa rõ",
  available: "Có lịch sử bảo dưỡng",
  not_available: "Không có lịch sử",
};

export const TRISTATE_LABELS: Record<NonNullable<CarListing["accident_history_status"]>, string> = {
  unknown: "Chưa xác minh",
  no: "Không",
  yes: "Có",
};

export function normalizePhoneForZalo(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("84")) return digits;
  if (digits.startsWith("0")) return `84${digits.slice(1)}`;
  return digits;
}

export function getCarLocation(car: CarListing): string {
  const parts = [car.district, car.province].filter(Boolean);
  return parts.join(", ") || car.province;
}

export function getCarCanonicalUrl(car: CarListing): string {
  if (car.canonical_url?.startsWith("http")) return car.canonical_url;
  return absoluteUrl(`/cars/${car.slug}`);
}

export function buildCarPageTitle(car: CarListing): string {
  if (car.meta_title) return car.meta_title;
  const brand = car.brand?.name ?? "";
  const model = car.model?.name ?? "";
  return `${car.title} - ${formatPrice(car.price)} | ${car.province} | Ôtô Đây Rồi`;
}

export function buildCarMetaDescription(car: CarListing): string {
  if (car.meta_description) return car.meta_description;
  const parts = [
    car.title,
    formatPrice(car.price),
    `năm ${car.year}`,
    car.mileage != null ? `${car.mileage.toLocaleString("vi-VN")} km` : null,
    car.province,
  ].filter(Boolean);
  return `${parts.join(" · ")}. Xem chi tiết và liên hệ người bán trên Ôtô Đây Rồi.`;
}

export function buildCarMetadata(car: CarListing): Metadata {
  const title = buildCarPageTitle(car);
  const description = buildCarMetaDescription(car);
  const canonical = getCarCanonicalUrl(car);
  const image = getListingImage(car);

  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      locale: "vi_VN",
      siteName: "Ôtô Đây Rồi",
      ...(image ? { images: [{ url: image, alt: car.title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export function buildCarJsonLd(car: CarListing): Record<string, unknown>[] {
  const image = getListingImage(car);
  const url = getCarCanonicalUrl(car);
  const sellerName = car.seller?.company_name || car.seller?.full_name || "Người bán";

  const crumbs: { name: string; path: string }[] = [
    { name: "Trang chủ", path: "/" },
    { name: "Mua bán ô tô", path: "/cars" },
  ];
  if (car.brand) crumbs.push({ name: car.brand.name, path: seoBrandPath(car.brand.slug) });
  if (car.brand && car.model) {
    crumbs.push({ name: car.model.name, path: seoBrandModelPath(car.brand.slug, car.model.slug) });
  }
  const provSlug = car.province ? PROVINCE_SEO_SLUGS[car.province] : null;
  if (provSlug) crumbs.push({ name: car.province, path: seoProvincePath(provSlug) });
  crumbs.push({ name: car.title, path: `/cars/${car.slug}` });

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };

  const vehicle = {
    "@context": "https://schema.org",
    "@type": "Vehicle",
    name: car.title,
    description: car.description || buildCarMetaDescription(car),
    url,
    image: image ? [image] : undefined,
    modelDate: String(car.year),
    mileageFromOdometer: car.mileage
      ? { "@type": "QuantitativeValue", value: car.mileage, unitCode: "KMT" }
      : undefined,
    vehicleTransmission: car.transmission,
    fuelType: car.fuel_type,
    color: car.color || undefined,
    offers: {
      "@type": "Offer",
      price: car.price,
      priceCurrency: "VND",
      availability: "https://schema.org/InStock",
      url,
      seller: {
        "@type": car.seller?.seller_type === "salon" ? "AutoDealer" : "Person",
        name: sellerName,
      },
    },
    brand: car.brand ? { "@type": "Brand", name: car.brand.name } : undefined,
  };

  return [breadcrumb, vehicle];
}

export function formatMileage(mileage: number | null | undefined): string {
  if (mileage == null) return "—";
  return `${mileage.toLocaleString("vi-VN")} km`;
}
