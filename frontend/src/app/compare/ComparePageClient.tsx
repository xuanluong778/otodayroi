"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import CompareTable from "@/components/compare/CompareTable";
import { useCompare } from "@/context/CompareContext";
import { api } from "@/lib/api";
import type { CompareListingItem } from "@/lib/types";

export default function ComparePageClient() {
  const searchParams = useSearchParams();
  const { items: trayItems, clearCompare } = useCompare();
  const [cars, setCars] = useState<CompareListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fromUrl = (searchParams.get("ids") || "")
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n > 0);

    const ids = fromUrl.length > 0 ? fromUrl : trayItems.map((i) => i.id);

    if (ids.length === 0) {
      setCars([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    api
      .compareCars(ids)
      .then((res) => setCars(res.items))
      .catch(() => setError("Không tải được dữ liệu so sánh"))
      .finally(() => setLoading(false));
  }, [searchParams, trayItems]);

  return (
    <div className="compare-page">
      <header className="compare-page__header">
        <div>
          <h1>So sánh xe</h1>
          <p>Tối đa 4 xe — chọn tiêu chí phù hợp trước khi liên hệ người bán.</p>
        </div>
        {cars.length > 0 && (
          <button type="button" className="compare-page__clear" onClick={clearCompare}>
            Xóa danh sách
          </button>
        )}
      </header>

      {loading ? (
        <div className="compare-page__status">Đang tải bảng so sánh...</div>
      ) : error ? (
        <div className="compare-page__status compare-page__status--error">
          <p>{error}</p>
          <Link href="/cars" className="car-cta car-cta--interest">
            Quay lại tìm xe
          </Link>
        </div>
      ) : (
        <CompareTable items={cars} />
      )}
    </div>
  );
}
