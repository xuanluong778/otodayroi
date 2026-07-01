"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import LeadStatusBadge from "@/components/leads/LeadStatusBadge";
import { api, ApiError } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { normalizePhoneForZalo } from "@/lib/carDetail";
import { formatPrice } from "@/lib/listingUtils";
import type { Lead, LeadStatus } from "@/lib/types";
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS } from "@/lib/types";
import "@/styles/leads.css";

export default function LeadDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const leadId = Number(params.id);
  const [lead, setLead] = useState<Lead | null>(null);
  const [status, setStatus] = useState<LeadStatus>("new");
  const [note, setNote] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    api
      .getSellerLead(leadId)
      .then((l) => {
        setLead(l);
        setStatus(l.status);
        setNote(l.note || "");
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) router.push("/login");
        else setError(err instanceof ApiError ? err.message : "Không tải được lead");
      })
      .finally(() => setLoading(false));
  }, [leadId, router]);

  const handleSave = async () => {
    if (!lead) return;
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const updated = await api.updateSellerLead(lead.id, {
        status: status !== lead.status ? status : undefined,
        note,
        status_note: status !== lead.status ? statusNote || undefined : undefined,
      });
      setLead(updated);
      setStatus(updated.status);
      setNote(updated.note || "");
      setStatusNote("");
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Lưu thất bại");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="leads-page__status">Đang tải...</div>;
  if (!lead) {
    return (
      <div className="leads-page__status leads-page__status--empty">
        <p>{error || "Không tìm thấy lead"}</p>
        <Link href="/dashboard/leads">Quay lại danh sách</Link>
      </div>
    );
  }

  const zalo = lead.buyer_phone;

  return (
    <div className="leads-page leads-page--detail">
      <Link href="/dashboard/leads" className="leads-page__back">
        ← Danh sách lead
      </Link>

      <header className="lead-detail__header">
        <div>
          <h1>{lead.buyer_name || "Khách ẩn danh"}</h1>
          <p className="lead-detail__meta">
            {LEAD_SOURCE_LABELS[lead.source]} · {new Date(lead.created_at).toLocaleString("vi-VN")}
          </p>
        </div>
        <LeadStatusBadge status={lead.status} />
      </header>

      <div className="lead-detail__grid">
        <section className="lead-detail__card">
          <h2>Thông tin khách</h2>
          <dl className="lead-detail__dl">
            <dt>Số điện thoại</dt>
            <dd>
              {lead.buyer_phone ? (
                <a href={`tel:${lead.buyer_phone}`}>{lead.buyer_phone}</a>
              ) : (
                "—"
              )}
            </dd>
            <dt>Email</dt>
            <dd>{lead.buyer_email || "—"}</dd>
            <dt>Lời nhắn</dt>
            <dd>{lead.message || "—"}</dd>
          </dl>
          <div className="lead-detail__ctas">
            {lead.buyer_phone && (
              <a href={`tel:${lead.buyer_phone}`} className="car-cta car-cta--call car-cta--sm">
                Gọi ngay
              </a>
            )}
            {zalo && (
              <a
                href={`https://zalo.me/${normalizePhoneForZalo(zalo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="car-cta car-cta--zalo car-cta--sm"
              >
                Zalo
              </a>
            )}
          </div>
        </section>

        <section className="lead-detail__card">
          <h2>Tin xe liên quan</h2>
          {lead.listing ? (
            <>
              {lead.listing.primary_image && (
                <img
                  src={lead.listing.primary_image}
                  alt=""
                  className="lead-detail__listing-img"
                />
              )}
              <Link href={`/cars/${lead.listing.slug}`} className="lead-detail__listing-title">
                {lead.listing.title}
              </Link>
              <p className="lead-detail__listing-price">{formatPrice(lead.listing.price)}</p>
              <p className="lead-detail__listing-meta">
                {lead.listing.year} · {lead.listing.province}
              </p>
            </>
          ) : (
            <p>Tin #{lead.listing_id}</p>
          )}
        </section>
      </div>

      <section className="lead-detail__card">
        <h2>Cập nhật trạng thái</h2>
        <div className="lead-detail__form">
          <label>
            Trạng thái
            <select value={status} onChange={(e) => setStatus(e.target.value as LeadStatus)}>
              {(Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map((s) => (
                <option key={s} value={s}>
                  {LEAD_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          {status !== lead.status && (
            <label>
              Ghi chú đổi trạng thái
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="VD: Đã gọi, hẹn xem xe cuối tuần"
              />
            </label>
          )}
          <label>
            Ghi chú nội bộ
            <textarea
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú riêng cho salon..."
            />
          </label>
          {error && <p className="leads-page__error">{error}</p>}
          {saved && <p className="lead-detail__saved">Đã lưu thay đổi</p>}
          <button type="button" className="car-cta car-cta--interest" onClick={handleSave} disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </section>

      <section className="lead-detail__card">
        <h2>Lịch sử trạng thái</h2>
        {lead.status_logs.length === 0 ? (
          <p className="lead-detail__empty-log">Chưa có lịch sử</p>
        ) : (
          <ol className="lead-detail__timeline">
            {lead.status_logs.map((log) => (
              <li key={log.id}>
                <span className="lead-detail__timeline-time">
                  {new Date(log.created_at).toLocaleString("vi-VN")}
                </span>
                <span className="lead-detail__timeline-change">
                  {log.from_status ? LEAD_STATUS_LABELS[log.from_status] : "—"} →{" "}
                  {LEAD_STATUS_LABELS[log.to_status]}
                </span>
                {log.note && <p className="lead-detail__timeline-note">{log.note}</p>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
