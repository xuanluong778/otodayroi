"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_LEAD_FILTERS,
  LeadCardList,
  LeadFilters,
  type LeadFiltersState,
  LeadTable,
} from "@/components/leads/LeadList";
import LeadStatsCards from "@/components/leads/LeadStatsCards";
import { api, ApiError } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { CarListing, Lead, LeadStats } from "@/lib/types";
import "@/styles/leads.css";

export default function SellerLeadsPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [listings, setListings] = useState<CarListing[]>([]);
  const [filters, setFilters] = useState<LeadFiltersState>(DEFAULT_LEAD_FILTERS);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (p: number, f: LeadFiltersState) => {
    setLoading(true);
    setError("");
    try {
      const params: Record<string, string | number | undefined> = {
        page: p,
        limit: 20,
        status: f.status || undefined,
        listing_id: f.listing_id ? Number(f.listing_id) : undefined,
        source: f.source || undefined,
        date_from: f.date_from ? `${f.date_from}T00:00:00` : undefined,
        date_to: f.date_to ? `${f.date_to}T23:59:59` : undefined,
      };
      const [leadRes, statsRes] = await Promise.all([
        api.getSellerLeads(params),
        api.getSellerLeadStats(),
      ]);
      setLeads(leadRes.items);
      setTotal(leadRes.total);
      setTotalPages(leadRes.total_pages);
      setStats(statsRes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push("/login");
        return;
      }
      setError(err instanceof ApiError ? err.message : "Tải leads thất bại");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    api.getMyListings().then(setListings).catch(() => {});
  }, [router]);

  useEffect(() => {
    if (!getToken()) return;
    setPage(1);
    load(1, filters);
  }, [filters, load]);

  const goPage = (p: number) => {
    setPage(p);
    load(p, filters);
  };

  return (
    <div className="leads-page">
      <header className="leads-page__header">
        <div>
          <Link href="/dashboard" className="leads-page__back">
            ← Bảng tin
          </Link>
          <h1>Khách quan tâm</h1>
          <p>Quản lý lead từ gọi điện, Zalo và form quan tâm.</p>
        </div>
      </header>

      {stats && <LeadStatsCards stats={stats} />}

      <LeadFilters filters={filters} listings={listings} onChange={setFilters} />

      {error && <div className="leads-page__error">{error}</div>}

      {loading ? (
        <div className="leads-page__status">Đang tải...</div>
      ) : leads.length === 0 ? (
        <div className="leads-page__status leads-page__status--empty">
          <p>Chưa có khách quan tâm</p>
          <p className="leads-page__hint">
            Khi buyer bấm gọi, Zalo hoặc gửi form trên tin đăng của bạn, lead sẽ hiện tại đây.
          </p>
          <Link href="/dashboard" className="car-cta car-cta--interest">
            Về bảng tin
          </Link>
        </div>
      ) : (
        <>
          <p className="leads-page__count">{total} lead</p>
          <LeadTable leads={leads} />
          <LeadCardList leads={leads} />
          {totalPages > 1 && (
            <nav className="leads-page__pagination">
              <button type="button" disabled={page <= 1} onClick={() => goPage(page - 1)}>
                Trước
              </button>
              <span>
                Trang {page} / {totalPages}
              </span>
              <button type="button" disabled={page >= totalPages} onClick={() => goPage(page + 1)}>
                Sau
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
