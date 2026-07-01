import type { Metadata } from "next";
import type { SalonPublic } from "@/lib/types";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

export function buildSalonMetadata(salon: SalonPublic): Metadata {
  const title = `${salon.name}${salon.is_verified ? " — Salon xác minh" : ""} | ${SITE_NAME}`;
  const description =
    salon.description?.slice(0, 155) ||
    `Xem ${salon.listing_count} xe đang bán tại ${salon.name}${salon.province ? `, ${salon.province}` : ""}. Liên hệ hotline/Zalo trực tiếp trên Ôtô Đây Rồi.`;
  const canonical = absoluteUrl(`/salons/${salon.slug}`);

  return {
    title,
    description,
    alternates: { canonical },
    robots: salon.is_verified ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      ...(salon.cover_url || salon.logo_url
        ? { images: [{ url: salon.cover_url || salon.logo_url || "" }] }
        : {}),
    },
  };
}

export function buildSalonJsonLd(salon: SalonPublic) {
  const url = absoluteUrl(`/salons/${salon.slug}`);
  const address = [salon.address, salon.district, salon.province].filter(Boolean).join(", ");

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: salon.name, item: url },
    ],
  };

  const business = {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: salon.name,
    url,
    image: salon.logo_url || salon.cover_url || undefined,
    telephone: salon.phone || undefined,
    description: salon.description || undefined,
    address: address
      ? {
          "@type": "PostalAddress",
          streetAddress: salon.address || undefined,
          addressLocality: salon.district || undefined,
          addressRegion: salon.province || undefined,
          addressCountry: "VN",
        }
      : undefined,
  };

  return [breadcrumb, business];
}
