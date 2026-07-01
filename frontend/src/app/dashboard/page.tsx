"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ListingQualityWarnings from "@/components/seller-dashboard/ListingQualityWarnings";
import SellerDashboardSkeleton from "@/components/seller-dashboard/SellerDashboardSkeleton";
import SellerLeadPreview from "@/components/seller-dashboard/SellerLeadPreview";
import SellerListingsTable from "@/components/seller-dashboard/SellerListingsTable";
import SellerPackageCard from "@/components/seller-dashboard/SellerPackageCard";
import SellerQuickActions from "@/components/seller-dashboard/SellerQuickActions";
import SellerStatsCards from "@/components/seller-dashboard/SellerStatsCards";
import { api, ApiError } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { SellerDashboardOverview } from "@/lib/types";
import "@/styles/seller-dashboard.css";

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<SellerDashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    api
      .getSellerDashboardOverview()
      .then(setData)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          router.push("/login");
          return;
        }
        setError(err instanceof ApiError ? err.message : "Tải dashboard thất bại");
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) return <SellerDashboardSkeleton />;

  if (error || !data) {
    return (
      <div className="seller-dashboard">
        <div className="seller-dashboard__error">
          <p>{error || "Không tải được dữ liệu"}</p>
          <button type="button" className="seller-btn seller-btn--primary" onClick={() => window.location.reload()}>
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const firstPublished = data.recent_listings.find((l) => l.status === "published");

  return (
    <div className="seller-dashboard">
      <header className="seller-dashboard__header">
        <div>
          <h1>Bảng tin người bán</h1>
          <p className="seller-dashboard__subtitle">
            Tổng quan hiệu quả tin đăng, gói dịch vụ và khách quan tâm.
          </p>
        </div>
      </header>

      <SellerQuickActions promoteListingId={firstPublished?.id} />

      <SellerStatsCards stats={data.stats} />

      <div className="seller-dashboard__layout">
        <div className="seller-dashboard__main">
          <section className="seller-section">
            <h2 className="seller-section__title">Tin đăng của bạn</h2>
            <SellerListingsTable listings={data.recent_listings} />
          </section>

          <ListingQualityWarnings warnings={data.quality_warnings} />
        </div>

        <aside className="seller-dashboard__aside">
          <SellerPackageCard packageStatus={data.package_status} />
          <SellerLeadPreview leads={data.recent_leads} />
        </aside>
      </div>
    </div>
  );
}
