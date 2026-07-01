"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { AdminDashboard } from "@/lib/types";

const STAT_CARDS: { key: keyof AdminDashboard; label: string }[] = [
  { key: "total_users", label: "Tổng user" },
  { key: "total_sellers", label: "Tổng seller" },
  { key: "total_listings", label: "Tổng tin đăng" },
  { key: "pending_listings", label: "Tin chờ duyệt" },
  { key: "published_listings", label: "Tin đã duyệt" },
  { key: "rejected_listings", label: "Tin bị từ chối" },
];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getAdminDashboard()
      .then(setStats)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Tải dashboard thất bại"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Đang tải dashboard...</p>;

  return (
    <div>
      <h1 className="admin-page-title">Dashboard</h1>
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {stats && (
        <>
          <div className="admin-stats">
            {STAT_CARDS.map(({ key, label }) => (
              <div key={key} className="admin-card admin-stat">
                <p className="admin-stat__label">{label}</p>
                <p className="admin-stat__value">{stats[key].toLocaleString("vi-VN")}</p>
              </div>
            ))}
          </div>

          <div className="admin-card" style={{ marginTop: 24, padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: "1rem" }}>Thao tác nhanh</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <Link href="/admin/listings/pending" className="admin-btn admin-btn--primary">
                Duyệt tin chờ ({stats.pending_listings})
              </Link>
              <Link href="/admin/users" className="admin-btn admin-btn--muted">
                Quản lý user
              </Link>
              <Link href="/admin/listings" className="admin-btn admin-btn--outline">
                Tất cả tin xe
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
