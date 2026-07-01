"use client";

import { useEffect, useState } from "react";
import ListingQualityBadge from "@/components/admin/ListingQualityBadge";
import { api } from "@/lib/api";
import {
  CONDITION_LABELS,
  FUEL_LABELS,
  formatPrice,
  STATUS_LABELS,
  TRANSMISSION_LABELS,
  type AdminListing,
  type ListingModerationLog,
} from "@/lib/types";

interface Props {
  listing: AdminListing | null;
  open: boolean;
  actionLoading?: boolean;
  onClose: () => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  onRequestChanges: (id: number) => void;
}

const ACTION_LABELS: Record<string, string> = {
  approve_listing: "Đã duyệt",
  reject_listing: "Từ chối",
  request_changes_listing: "Yêu cầu sửa",
  hide_listing: "Ẩn tin",
};

export default function AdminListingReviewModal({
  listing,
  open,
  actionLoading,
  onClose,
  onApprove,
  onReject,
  onRequestChanges,
}: Props) {
  const [logs, setLogs] = useState<ListingModerationLog[]>([]);

  useEffect(() => {
    if (!open || !listing) {
      setLogs([]);
      return;
    }
    api.getListingModerationLogs(listing.id).then(setLogs).catch(() => setLogs([]));
  }, [open, listing]);

  if (!open || !listing) return null;

  const images = listing.images?.length
    ? [...listing.images].sort((a, b) => a.sort_order - b.sort_order)
    : [];

  return (
    <div className="admin-modal-overlay admin-review-modal-overlay" role="dialog" aria-modal="true">
      <div className="admin-review-modal">
        <header className="admin-review-modal__head">
          <div>
            <h2>{listing.title}</h2>
            <p className="admin-review-muted">
              {listing.brand?.name} {listing.model?.name} · {listing.year} · {listing.province}
            </p>
          </div>
          <button type="button" className="admin-review-modal__close" onClick={onClose} aria-label="Đóng">
            ×
          </button>
        </header>

        <div className="admin-review-modal__grid">
          <section>
            <h3>Ảnh xe ({images.length})</h3>
            {images.length === 0 ? (
              <p className="admin-review-muted">Chưa có ảnh</p>
            ) : (
              <div className="admin-review-gallery">
                {images.map((img) => (
                  <a key={img.id} href={img.url} target="_blank" rel="noreferrer">
                    <img src={img.url} alt="" />
                  </a>
                ))}
              </div>
            )}
          </section>

          <aside className="admin-review-modal__side">
            <div className="admin-review-modal__score">
              <span>Điểm chất lượng</span>
              <ListingQualityBadge score={listing.quality_score} />
            </div>
            <p className="admin-review-modal__price">{formatPrice(listing.price)}</p>
            <p>
              <span className="admin-badge admin-badge--pending">{STATUS_LABELS[listing.status]}</span>
            </p>

            {listing.quality_warnings.length > 0 && (
              <div className="admin-review-modal__warnings">
                <h3>Cảnh báo hệ thống</h3>
                <ul>
                  {listing.quality_warnings.map((w) => (
                    <li key={w.warning_type} className={w.severity === "warn" ? "is-warn" : ""}>
                      {w.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="admin-review-modal__seller">
              <h3>Seller</h3>
              <p>{listing.seller?.company_name || listing.seller?.full_name || "—"}</p>
              <p className="admin-review-muted">{listing.seller_email}</p>
              <p className="admin-review-muted">{listing.seller?.phone || "—"}</p>
            </div>

            {logs.length > 0 && (
              <div className="admin-review-modal__logs">
                <h3>Lịch sử duyệt</h3>
                <ul>
                  {logs.map((log) => (
                    <li key={log.id}>
                      <strong>{ACTION_LABELS[log.action] || log.action}</strong>
                      {log.admin_name ? ` · ${log.admin_name}` : ""}
                      <br />
                      <span className="admin-review-muted">
                        {new Date(log.created_at).toLocaleString("vi-VN")}
                      </span>
                      {log.details?.reason && (
                        <p className="admin-review-modal__reason">{log.details.reason}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>

        <section className="admin-review-modal__specs">
          <h3>Thông số</h3>
          <dl className="admin-review-specs">
            <div>
              <dt>Km</dt>
              <dd>{listing.mileage != null ? `${listing.mileage.toLocaleString("vi-VN")} km` : "—"}</dd>
            </div>
            <div>
              <dt>Hộp số</dt>
              <dd>{TRANSMISSION_LABELS[listing.transmission]}</dd>
            </div>
            <div>
              <dt>Nhiên liệu</dt>
              <dd>{FUEL_LABELS[listing.fuel_type]}</dd>
            </div>
            <div>
              <dt>Tình trạng</dt>
              <dd>{CONDITION_LABELS[listing.condition]}</dd>
            </div>
            <div>
              <dt>Giấy tờ</dt>
              <dd>{listing.registration_status || "—"}</dd>
            </div>
            <div>
              <dt>Bảo dưỡng</dt>
              <dd>{listing.maintenance_history_status || "—"}</dd>
            </div>
          </dl>
        </section>

        <section className="admin-review-modal__desc">
          <h3>Mô tả</h3>
          <p>{listing.description?.trim() || "—"}</p>
        </section>

        <footer className="admin-review-modal__actions">
          <button
            type="button"
            className="admin-btn admin-btn--success"
            disabled={actionLoading}
            onClick={() => onApprove(listing.id)}
          >
            Duyệt tin
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--muted"
            disabled={actionLoading}
            onClick={() => onRequestChanges(listing.id)}
          >
            Yêu cầu sửa
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--danger"
            disabled={actionLoading}
            onClick={() => onReject(listing.id)}
          >
            Từ chối
          </button>
          <button type="button" className="admin-btn admin-btn--outline" onClick={onClose}>
            Đóng
          </button>
        </footer>
      </div>
    </div>
  );
}
