import type { Metadata } from "next";
import type { CarListing } from "@/lib/types";
import { formatPrice, getListingImage } from "@/lib/listingUtils";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

export { getSiteUrl as SITE_URL, absoluteUrl } from "@/lib/site";

export interface SeoBreadcrumbItem {
  name: string;
  path: string;
}

export interface SeoRelatedLink {
  label: string;
  href: string;
}

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoLandingData {
  page_type: string;
  slug: string;
  filters: Record<string, unknown>;
  title: string;
  h1: string;
  meta_title: string;
  meta_description: string;
  intro_text: string;
  listings: CarListing[];
  total: number;
  related_links: SeoRelatedLink[];
  breadcrumb: SeoBreadcrumbItem[];
  canonical_url: string;
  should_index: boolean;
  faq: SeoFaqItem[];
}

export function buildSeoLandingMetadata(data: SeoLandingData): Metadata {
  const canonical = data.canonical_url.startsWith("http")
    ? data.canonical_url
    : absoluteUrl(data.canonical_url.startsWith("/") ? data.canonical_url : `/mua-ban-oto/${data.slug}`);

  return {
    title: data.meta_title,
    description: data.meta_description,
    alternates: { canonical },
    robots: data.should_index
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title: data.meta_title,
      description: data.meta_description,
      url: canonical,
      type: "website",
      siteName: "Ôtô Đây Rồi",
    },
  };
}

export function buildSeoLandingJsonLd(data: SeoLandingData) {
  const canonical = data.canonical_url.startsWith("http")
    ? data.canonical_url
    : absoluteUrl(data.canonical_url.startsWith("/") ? data.canonical_url : `/mua-ban-oto/${data.slug}`);

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: data.breadcrumb.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.path.startsWith("http") ? item.path : absoluteUrl(item.path),
    })),
  };

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: data.h1,
    numberOfItems: data.total,
    itemListElement: data.listings.slice(0, 10).map((car, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${absoluteUrl(`/cars/${car.slug}`)}`,
      item: {
        "@type": "Vehicle",
        name: car.title,
        brand: car.brand?.name,
        model: car.model?.name,
        vehicleModelDate: car.year,
        mileageFromOdometer: car.mileage
          ? { "@type": "QuantitativeValue", value: car.mileage, unitCode: "KMT" }
          : undefined,
        offers: {
          "@type": "Offer",
          price: car.price,
          priceCurrency: "VND",
          availability: "https://schema.org/InStock",
        },
        image: getListingImage(car) || undefined,
      },
    })),
  };

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Ôtô Đây Rồi",
    url: absoluteUrl("/"),
    logo: absoluteUrl("/logo.png"),
  };

  const faqPage =
    data.faq.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: data.faq.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }
      : null;

  const webPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: data.h1,
    description: data.intro_text,
    url: canonical,
  };

  return [breadcrumb, itemList, organization, webPage, faqPage].filter(Boolean);
}

/** SEO landing path helpers for internal links */
export function seoBrandPath(brandSlug: string): string {
  return `/mua-ban-oto/${brandSlug}`;
}

export function seoBrandModelPath(brandSlug: string, modelSlug: string): string {
  return `/mua-ban-oto/${brandSlug}-${modelSlug}`;
}

export function seoProvincePath(provinceSlug: string): string {
  return `/mua-ban-oto/${provinceSlug}`;
}

export const PROVINCE_SEO_SLUGS: Record<string, string> = {
  "Hà Nội": "ha-noi",
  "TP. Hồ Chí Minh": "tp-ho-chi-minh",
  "Đà Nẵng": "da-nang",
  "Hải Phòng": "hai-phong",
  "Cần Thơ": "can-tho",
  "Bình Dương": "binh-duong",
  "Đồng Nai": "dong-nai",
  "Khánh Hòa": "khanh-hoa",
  "Lâm Đồng": "lam-dong",
  "Quảng Ninh": "quang-ninh",
  "Bà Rịa - Vũng Tàu": "ba-ria-vung-tau",
  "Bắc Ninh": "bac-ninh",
  "Thanh Hóa": "thanh-hoa",
  "Nghệ An": "nghe-an",
  Huế: "hue",
};

export function formatSeoPriceLabel(price: number): string {
  return formatPrice(price);
}
