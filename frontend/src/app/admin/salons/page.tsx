"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import VerifiedSalonBadge from "@/components/salon/VerifiedSalonBadge";
import { api, ApiError } from "@/lib/api";
import { BUSINESS_LICENSE_LABELS, type Salon } from "@/lib/types";

export default function AdminSalonsPage() {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    api
      .getAdminSalons()
      .then((res) => setSalons(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Tải danh sách salon thất bại"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleVerify = async (id: number) => {
    setActionId(id);
    try {
      await api.verifySalon(id);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Duyệt thất bại");
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id: number) => {
    const reason = window.prompt("Lý do từ chối (tùy chọn):") || undefined;
    setActionId(id);
    try {
      await api.rejectSalon(id, reason);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Từ chối thất bại");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div>
      <h1 className="admin-page-title">Salon xác minh</h1>
      <p className="admin-review-muted" style={{ marginBottom: 16 }}>
        Duyệt salon đối tác để hiển thị badge &quot;Salon xác minh&quot; trên tin đăng.
      </p>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <p>Đang tải...</p>
      ) : salons.length === 0 ? (
        <div className="admin-card admin-alert--empty">Chưa có salon nào đăng ký.</div>
      ) : (
        <div className="admin-table-wrap admin-card">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Salon</th>
                <th>Chủ salon</th>
                <th>Tỉnh</th>
                <th>Trạng thái</th>
                <th>Xác minh</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {salons.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <br />
                    <Link href={`/salons/${s.slug}`} className="admin-review-muted" target="_blank">
                      /salons/{s.slug}
                    </Link>
                  </td>
                  <td>
                    {s.owner_name}
                    <br />
                    <span className="admin-review-muted">{s.owner_email}</span>
                  </td>
                  <td>{s.province || "—"}</td>
                  <td>{BUSINESS_LICENSE_LABELS[s.business_license_status]}</td>
                  <td>
                    {s.is_verified ? (
                      <VerifiedSalonBadge verified slug={s.slug} />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <div className="admin-review-actions">
                      {!s.is_verified && (
                        <button
                          type="button"
                          className="admin-btn admin-btn--success"
                          disabled={actionId === s.id}
                          onClick={() => handleVerify(s.id)}
                        >
                          Duyệt
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger"
                        disabled={actionId === s.id}
                        onClick={() => handleReject(s.id)}
                      >
                        Từ chối
                      </button>
                    </div>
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
