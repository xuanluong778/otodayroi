"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { AdminUser } from "@/lib/types";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState<number | null>(null);
  const [grantUserId, setGrantUserId] = useState<number | null>(null);
  const [grantSlug, setGrantSlug] = useState("goi-salon-pro");
  const [quotaPreview, setQuotaPreview] = useState<string>("");

  const load = useCallback(async (p: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getAdminUsers(p);
      setUsers(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Tải danh sách user thất bại");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  const viewQuota = async (userId: number) => {
    setActionId(userId);
    try {
      const q = await api.getAdminUserQuota(userId);
      setQuotaPreview(
        `${q.package_name}: ${q.used_active_listings}/${q.max_active_listings} tin, đẩy ${q.boost_credits_remaining}/${q.monthly_boost_credits}`,
      );
      setGrantUserId(userId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Tải quota thất bại");
    } finally {
      setActionId(null);
    }
  };

  const grantPackage = async () => {
    if (!grantUserId) return;
    setActionId(grantUserId);
    try {
      const q = await api.grantAdminSubscription(grantUserId, grantSlug);
      setQuotaPreview(
        `Đã cấp ${q.package_name}: ${q.used_active_listings}/${q.max_active_listings} tin`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Cấp gói thất bại");
    } finally {
      setActionId(null);
    }
  };

  const toggleStatus = async (user: AdminUser) => {
    setActionId(user.id);
    try {
      const updated = await api.updateUserStatus(user.id, !user.is_active);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Cập nhật thất bại");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div>
      <h1 className="admin-page-title">Quản lý user</h1>
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {quotaPreview && grantUserId && (
        <div className="admin-card mb-4 p-4 text-sm">
          <p className="mb-2">User #{grantUserId}: {quotaPreview}</p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={grantSlug}
              onChange={(e) => setGrantSlug(e.target.value)}
              className="rounded border px-2 py-1"
            >
              <option value="goi-basic-seller">Basic Seller</option>
              <option value="goi-salon-pro">Salon Pro</option>
              <option value="goi-salon-vip">Salon VIP</option>
            </select>
            <button type="button" className="admin-btn admin-btn--sm" onClick={grantPackage} disabled={actionId === grantUserId}>
              Cấp gói thủ công
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="admin-loading">Đang tải...</p>
      ) : users.length === 0 ? (
        <div className="admin-card admin-alert--empty">Chưa có user nào.</div>
      ) : (
        <>
          <div className="admin-table-wrap admin-table-wrap--desktop">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Email</th>
                  <th>SĐT</th>
                  <th>Role</th>
                  <th>Trạng thái</th>
                  <th>Số tin</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.full_name}</td>
                    <td>{u.email}</td>
                    <td>{u.phone || "—"}</td>
                    <td>{u.role}</td>
                    <td>
                      <span className={`admin-badge ${u.is_active ? "admin-badge--active" : "admin-badge--blocked"}`}>
                        {u.is_active ? "Active" : "Blocked"}
                      </span>
                    </td>
                    <td>{u.listing_count}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          className={`admin-btn ${u.is_active ? "admin-btn--danger" : "admin-btn--success"}`}
                          disabled={actionId === u.id || u.role === "admin"}
                          onClick={() => toggleStatus(u)}
                        >
                          {u.is_active ? "Khóa" : "Mở khóa"}
                        </button>
                        {u.role === "seller" && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--sm"
                            disabled={actionId === u.id}
                            onClick={() => viewQuota(u.id)}
                          >
                            Quota
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-mobile-cards">
            {users.map((u) => (
              <article key={u.id} className="admin-mobile-card">
                <div className="admin-mobile-card__head">
                  <h3 className="admin-mobile-card__title">{u.full_name}</h3>
                  <span className={`admin-badge ${u.is_active ? "admin-badge--active" : "admin-badge--blocked"}`}>
                    {u.is_active ? "Active" : "Blocked"}
                  </span>
                </div>
                <p className="admin-mobile-card__row">{u.email}</p>
                <p className="admin-mobile-card__row">SĐT: {u.phone || "—"} · Role: {u.role}</p>
                <p className="admin-mobile-card__row">Số tin: {u.listing_count}</p>
                <div className="admin-mobile-card__actions">
                  <button
                    type="button"
                    className={`admin-mobile-card__btn admin-btn ${u.is_active ? "admin-btn--danger" : "admin-btn--success"}`}
                    disabled={actionId === u.id || u.role === "admin"}
                    onClick={() => toggleStatus(u)}
                  >
                    {u.is_active ? "Khóa" : "Mở khóa"}
                  </button>
                  {u.role === "seller" && (
                    <button
                      type="button"
                      className="admin-mobile-card__btn admin-btn admin-btn--sm"
                      disabled={actionId === u.id}
                      onClick={() => viewQuota(u.id)}
                    >
                      Quota
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {totalPages > 1 && (
        <div className="admin-pagination">
          <button type="button" className="admin-btn admin-btn--outline" disabled={page <= 1} onClick={() => load(page - 1)}>
            Trước
          </button>
          <span>Trang {page} / {totalPages}</span>
          <button type="button" className="admin-btn admin-btn--outline" disabled={page >= totalPages} onClick={() => load(page + 1)}>
            Sau
          </button>
        </div>
      )}
    </div>
  );
}
