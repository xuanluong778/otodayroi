import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SalonPublicView from "@/components/salon/SalonPublicView";
import { API_BASE } from "@/lib/types";
import type { CarListing, SalonPublic } from "@/lib/types";
import { buildSalonJsonLd, buildSalonMetadata } from "@/lib/salonSeo";
import "@/styles/salon.css";

type Props = { params: { slug: string } };

async function getSalon(slug: string): Promise<SalonPublic | null> {
  try {
    const res = await fetch(`${API_BASE}/salons/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getSalonListings(slug: string): Promise<CarListing[]> {
  try {
    const res = await fetch(`${API_BASE}/salons/${encodeURIComponent(slug)}/listings?limit=24`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.items ?? [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const salon = await getSalon(params.slug);
  if (!salon) return { title: "Không tìm thấy salon", robots: { index: false } };
  return buildSalonMetadata(salon);
}

export default async function SalonPublicPage({ params }: Props) {
  const salon = await getSalon(params.slug);
  if (!salon) notFound();

  const listings = await getSalonListings(params.slug);
  const jsonLd = buildSalonJsonLd(salon);

  return (
    <>
      {jsonLd.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <SalonPublicView salon={salon} initialListings={listings} />
    </>
  );
}
