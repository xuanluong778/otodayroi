"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { PaymentRecord, formatPrice } from "@/lib/types";

const STATUS_LABELS: Record<string, string> = {
  pending: "Chờ thanh toán",
  completed: "Đã thanh toán",
  failed: "Thất bại",
  cancelled: "Đã hủy",
};

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPayments(await api.getAdminPayments());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Tải thanh toán thất bại");
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h1 className="admin-page-title">Quản lý thanh toán</h1>
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <p>Đang tải...</p>
      ) : payments.length === 0 ? (
        <div className="admin-card admin-alert--empty">Chưa có giao dịch nào.</div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Mã CK</th>
                <th>Số tiền</th>
                <th>Loại</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td>#{p.id}</td>
                  <td>
                    <code>{p.payment_code || "—"}</code>
                  </td>
                  <td>{formatPrice(p.amount)}</td>
                  <td>{p.payment_type}</td>
                  <td>
                    <span
                      className={
                        p.status === "completed"
                          ? "admin-badge admin-badge--active"
                          : p.status === "pending"
                            ? "admin-badge admin-badge--pending"
                            : "admin-badge admin-badge--hidden"
                      }
                    >
                      {STATUS_LABELS[p.status] || p.status}
                    </span>
                  </td>
                  <td>{new Date(p.created_at).toLocaleString("vi-VN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
