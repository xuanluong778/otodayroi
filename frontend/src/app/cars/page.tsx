import type { Metadata } from "next";
import { Suspense } from "react";
import { absoluteUrl, NOINDEX_FOLLOW_ROBOTS } from "@/lib/site";
import CarsPage from "./CarsPage";

type Props = { searchParams: Record<string, string | string[] | undefined> };

export function generateMetadata({ searchParams }: Props): Metadata {
  const hasQuery = Object.keys(searchParams || {}).some((k) => {
    const v = searchParams[k];
    return v !== undefined && v !== "";
  });

  return {
    title: "Mua bán ô tô cũ và mới | Ôtô Đây Rồi",
    description: "Tìm kiếm và so sánh tin bán ô tô cũ, mới trên toàn quốc — giá minh bạch, liên hệ nhanh.",
    alternates: { canonical: absoluteUrl("/cars") },
    robots: hasQuery ? NOINDEX_FOLLOW_ROBOTS : { index: true, follow: true },
  };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Đang tải...</div>}>
      <CarsPage />
    </Suspense>
  );
}
