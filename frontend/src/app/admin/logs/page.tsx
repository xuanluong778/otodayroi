"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { ADMIN_ACTION_LABELS, type AdminLog } from "@/lib/types";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("vi-VN");
}

function formatDetails(log: AdminLog) {
  if (!log.details) return "—";
  if (log.details.reason) return String(log.details.reason);
  if (log.details.old_role && log.details.new_role) {
    return `${log.details.old_role} → ${log.details.new_role}`;
  }
  if (typeof log.details.is_active === "boolean") {
    return log.details.is_active ? "Mở khóa" : "Khóa tài khoản";
  }
  return JSON.stringify(log.details);
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (p: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getAdminLogs(p);
      setLogs(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Tải log thất bại");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  return (
    <div>
      <h1 className="admin-page-title">Báo cáo / log</h1>
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <p>Đang tải...</p>
      ) : logs.length === 0 ? (
        <div className="admin-card admin-alert--empty">Chưa có log hành động admin.</div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Admin</th>
                <th>Hành động</th>
                <th>Đối tượng</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{formatDate(log.created_at)}</td>
                  <td>{log.admin_name || "—"}</td>
                  <td>{ADMIN_ACTION_LABELS[log.action] || log.action}</td>
                  <td>
                    {log.target_type} #{log.target_id}
                  </td>
                  <td>{formatDetails(log)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="admin-pagination">
          <button type="button" className="admin-btn admin-btn--outline" disabled={page <= 1} onClick={() => load(page - 1)}>
            Trước
          </button>
          <span>
            Trang {page} / {totalPages}
          </span>
          <button type="button" className="admin-btn admin-btn--outline" disabled={page >= totalPages} onClick={() => load(page + 1)}>
            Sau
          </button>
        </div>
      )}
    </div>
  );
}
