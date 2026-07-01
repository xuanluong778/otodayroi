"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { ListingPackage } from "@/lib/types";

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<ListingPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPackages(await api.getAdminPackages());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Tải gói thất bại");
      setPackages([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async (pkg: ListingPackage) => {
    setSavingId(pkg.id);
    try {
      const updated = await api.updateAdminPackage(pkg.id, { is_active: !pkg.is_active });
      setPackages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Cập nhật thất bại");
    } finally {
      setSavingId(null);
    }
  };

  const updatePrice = async (pkg: ListingPackage, price: number) => {
    if (!Number.isFinite(price) || price < 0) return;
    setSavingId(pkg.id);
    try {
      const updated = await api.updateAdminPackage(pkg.id, { price });
      setPackages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Cập nhật giá thất bại");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <h1 className="admin-page-title">Quản lý gói dịch vụ</h1>
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <p>Đang tải...</p>
      ) : packages.length === 0 ? (
        <div className="admin-card admin-alert--empty">Chưa có gói nào.</div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên gói</th>
                <th>Loại</th>
                <th>Giá</th>
                <th>Thời hạn</th>
                <th>Trạng thái</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {packages.map((pkg) => (
                <tr key={pkg.id}>
                  <td>
                    <strong>{pkg.name}</strong>
                    <br />
                    <span className="text-muted">{pkg.slug}</span>
                  </td>
                  <td>{pkg.package_type}</td>
                  <td>
                    <input
                      type="number"
                      defaultValue={pkg.price}
                      min={0}
                      className="w-28 rounded border px-2 py-1 text-sm"
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (val !== pkg.price) updatePrice(pkg, val);
                      }}
                      disabled={savingId === pkg.id}
                    />
                  </td>
                  <td>{pkg.duration_days ? `${pkg.duration_days} ngày` : "—"}</td>
                  <td>
                    <span className={pkg.is_active !== false ? "admin-badge admin-badge--active" : "admin-badge admin-badge--hidden"}>
                      {pkg.is_active !== false ? "Đang bán" : "Tắt"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="admin-btn admin-btn--sm"
                      disabled={savingId === pkg.id}
                      onClick={() => toggleActive(pkg)}
                    >
                      {pkg.is_active !== false ? "Tắt gói" : "Bật gói"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
