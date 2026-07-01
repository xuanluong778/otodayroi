import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { API_BASE } from "@/lib/types";
import type { CarListing } from "@/lib/types";
import { buildCarJsonLd, buildCarMetadata } from "@/lib/carDetail";
import CarDetailView from "@/components/car-detail/CarDetailView";
import "@/styles/car-detail.css";

async function getCar(slug: string): Promise<CarListing | null> {
  try {
    const res = await fetch(`${API_BASE}/cars/${slug}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getSimilar(slug: string): Promise<CarListing[]> {
  try {
    const res = await fetch(`${API_BASE}/cars/${slug}/similar?limit=6`, { next: { revalidate: 120 } });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const car = await getCar(params.slug);
  if (!car) {
    return { title: "Không tìm thấy xe | Ôtô Đây Rồi" };
  }
  return buildCarMetadata(car);
}

export default async function CarDetailPage({ params }: { params: { slug: string } }) {
  const car = await getCar(params.slug);
  if (!car) notFound();

  const similar = await getSimilar(params.slug);
  const jsonLd = buildCarJsonLd(car);

  return (
    <>
      {jsonLd.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <CarDetailView car={car} similar={similar} />
    </>
  );
}
