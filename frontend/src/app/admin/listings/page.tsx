"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { getListingImage } from "@/lib/listingUtils";
import {
  CarListing,
  ListingStatus,
  PROVINCES,
  STATUS_LABELS,
  formatPrice,
} from "@/lib/types";

const STATUS_OPTIONS: (ListingStatus | "")[] = [
  "",
  "draft",
  "pending_review",
  "published",
  "rejected",
  "changes_requested",
  "hidden",
];

function statusBadgeClass(status: ListingStatus) {
  switch (status) {
    case "pending_review":
      return "admin-badge--pending";
    case "published":
      return "admin-badge--published";
    case "rejected":
      return "admin-badge--rejected";
    case "changes_requested":
      return "admin-badge--changes_requested";
    case "hidden":
      return "admin-badge--hidden";
    default:
      return "";
  }
}

export default function AdminAllListingsPage() {
  const [listings, setListings] = useState<CarListing[]>([]);
  const [brands, setBrands] = useState<{ id: number; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    q: "",
    status: "",
    brand_id: "",
    price_min: "",
    price_max: "",
    province: "",
    seller_id: "",
  });

  useEffect(() => {
    api.getBrands().then(setBrands);
  }, []);

  const fetchListings = useCallback(
    async (p: number, f = filters) => {
      setLoading(true);
      setError("");
      try {
        const res = await api.getAdminListings({
          page: p,
          limit: 20,
          q: f.q || undefined,
          status: f.status || undefined,
          brand_id: f.brand_id ? Number(f.brand_id) : undefined,
          price_min: f.price_min ? Number(f.price_min) : undefined,
          price_max: f.price_max ? Number(f.price_max) : undefined,
          province: f.province || undefined,
          seller_id: f.seller_id ? Number(f.seller_id) : undefined,
        });
        setListings(res.items);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Tải danh sách tin thất bại");
        setListings([]);
      } finally {
        setLoading(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    fetchListings(1);
  }, [fetchListings]);

  const onFilter = (e: FormEvent) => {
    e.preventDefault();
    fetchListings(1);
  };

  const handleHide = async (id: number) => {
    if (!confirm("Ẩn tin này khỏi website?")) return;
    try {
      const updated = await api.hideListing(id);
      setListings((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Ẩn tin thất bại");
    }
  };

  return (
    <div>
      <h1 className="admin-page-title">Tất cả tin xe</h1>
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <form onSubmit={onFilter} className="admin-card admin-filters">
        <input
          type="search"
          placeholder="Từ khóa..."
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
        />
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">Tất cả trạng thái</option>
          {STATUS_OPTIONS.filter(Boolean).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s as ListingStatus]}
            </option>
          ))}
        </select>
        <select value={filters.brand_id} onChange={(e) => setFilters({ ...filters, brand_id: e.target.value })}>
          <option value="">Tất cả hãng</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          placeholder="Giá từ"
          value={filters.price_min}
          onChange={(e) => setFilters({ ...filters, price_min: e.target.value })}
        />
        <input
          type="number"
          placeholder="Giá đến"
          value={filters.price_max}
          onChange={(e) => setFilters({ ...filters, price_max: e.target.value })}
        />
        <select value={filters.province} onChange={(e) => setFilters({ ...filters, province: e.target.value })}>
          <option value="">Tất cả khu vực</option>
          {PROVINCES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <input
          type="number"
          placeholder="ID người đăng"
          value={filters.seller_id}
          onChange={(e) => setFilters({ ...filters, seller_id: e.target.value })}
        />
        <button type="submit" className="admin-btn admin-btn--primary">
          Lọc
        </button>
      </form>

      {loading ? (
        <p>Đang tải...</p>
      ) : listings.length === 0 ? (
        <div className="admin-card admin-alert--empty">Không tìm thấy tin phù hợp.</div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tin</th>
                <th>Giá</th>
                <th>Hãng / Năm</th>
                <th>Khu vực</th>
                <th>Người đăng</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => {
                const image = getListingImage(l);
                return (
                  <tr key={l.id}>
                    <td>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        {image && (
                          <img src={image} alt="" style={{ width: 56, height: 42, objectFit: "cover", borderRadius: 6 }} />
                        )}
                        <span>{l.title}</span>
                      </div>
                    </td>
                    <td style={{ color: "#d32f2f", fontWeight: 700 }}>{formatPrice(l.price)}</td>
                    <td>
                      {l.brand?.name} · {l.year}
                    </td>
                    <td>{l.province}</td>
                    <td>{l.seller?.full_name || "—"}</td>
                    <td>
                      <span className={`admin-badge ${statusBadgeClass(l.status)}`}>{STATUS_LABELS[l.status]}</span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <Link href={`/cars/${l.slug}`} className="admin-btn admin-btn--outline" target="_blank">
                          Xem
                        </Link>
                        {(l.status === "published" || l.status === "pending_review") && (
                          <button type="button" className="admin-btn admin-btn--danger" onClick={() => handleHide(l.id)}>
                            Ẩn
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="admin-pagination">
          <button type="button" className="admin-btn admin-btn--outline" disabled={page <= 1} onClick={() => fetchListings(page - 1)}>
            Trước
          </button>
          <span>
            Trang {page} / {totalPages}
          </span>
          <button
            type="button"
            className="admin-btn admin-btn--outline"
            disabled={page >= totalPages}
            onClick={() => fetchListings(page + 1)}
          >
            Sau
          </button>
        </div>
      )}
    </div>
  );
}
