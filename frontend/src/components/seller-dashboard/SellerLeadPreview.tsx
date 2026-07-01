import Link from "next/link";
import type { Lead } from "@/lib/types";
import { LEAD_SOURCE_LABELS } from "@/lib/types";
import LeadStatusBadge from "@/components/leads/LeadStatusBadge";

interface Props {
  leads: Lead[];
}

export default function SellerLeadPreview({ leads }: Props) {
  return (
    <section className="seller-lead-preview">
      <div className="seller-lead-preview__head">
        <h2>Lead mới</h2>
        <Link href="/dashboard/leads" className="seller-lead-preview__all">
          Xem tất cả
        </Link>
      </div>

      {leads.length === 0 ? (
        <p className="seller-lead-preview__empty">Chưa có khách quan tâm. Đẩy tin và bổ sung ảnh để tăng lead.</p>
      ) : (
        <ul className="seller-lead-preview__list">
          {leads.map((lead) => (
            <li key={lead.id}>
              <Link href={`/dashboard/leads/${lead.id}`} className="seller-lead-preview__item">
                <div className="seller-lead-preview__row">
                  <strong>{lead.buyer_name || "Khách ẩn danh"}</strong>
                  <LeadStatusBadge status={lead.status} />
                </div>
                <p className="seller-lead-preview__meta">
                  {lead.listing?.title || `Tin #${lead.listing_id}`}
                </p>
                <p className="seller-lead-preview__sub">
                  {LEAD_SOURCE_LABELS[lead.source]} · {new Date(lead.created_at).toLocaleString("vi-VN")}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
