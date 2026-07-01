import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeoLandingView from "@/components/seo/SeoLandingView";
import { API_BASE } from "@/lib/types";
import {
  buildSeoLandingJsonLd,
  buildSeoLandingMetadata,
  type SeoLandingData,
} from "@/lib/seoLanding";
import "@/styles/listings.css";

type Props = { params: { slug: string } };

async function getSeoLanding(slug: string): Promise<SeoLandingData | null> {
  try {
    const res = await fetch(`${API_BASE}/seo/landing/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
    });
    if (res.status === 404) return null;
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getSeoLanding(params.slug);
  if (!data) return { title: "Không tìm thấy trang | Ôtô Đây Rồi", robots: { index: false } };
  return buildSeoLandingMetadata(data);
}

export default async function MuaBanOtoSeoPage({ params }: Props) {
  const data = await getSeoLanding(params.slug);
  if (!data) notFound();

  const jsonLd = buildSeoLandingJsonLd(data);

  return (
    <>
      {jsonLd.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <SeoLandingView initial={data} />
    </>
  );
}
