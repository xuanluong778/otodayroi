"use client";

import Link from "next/link";
import type { CarListing, Lead, LeadSource, LeadStatus } from "@/lib/types";
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS } from "@/lib/types";
import LeadStatusBadge from "./LeadStatusBadge";

export interface LeadFiltersState {
  status: string;
  listing_id: string;
  source: string;
  date_from: string;
  date_to: string;
}

export const DEFAULT_LEAD_FILTERS: LeadFiltersState = {
  status: "",
  listing_id: "",
  source: "",
  date_from: "",
  date_to: "",
};

interface FilterProps {
  filters: LeadFiltersState;
  listings: CarListing[];
  onChange: (f: LeadFiltersState) => void;
}

export function LeadFilters({ filters, listings, onChange }: FilterProps) {
  const update = (key: keyof LeadFiltersState, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="lead-filters">
      <select
        value={filters.status}
        onChange={(e) => update("status", e.target.value)}
        className="lead-filters__select"
        aria-label="Trạng thái"
      >
        <option value="">Tất cả trạng thái</option>
        {(Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map((s) => (
          <option key={s} value={s}>
            {LEAD_STATUS_LABELS[s]}
          </option>
        ))}
      </select>

      <select
        value={filters.listing_id}
        onChange={(e) => update("listing_id", e.target.value)}
        className="lead-filters__select"
        aria-label="Tin xe"
      >
        <option value="">Tất cả tin xe</option>
        {listings.map((l) => (
          <option key={l.id} value={l.id}>
            {l.title}
          </option>
        ))}
      </select>

      <select
        value={filters.source}
        onChange={(e) => update("source", e.target.value)}
        className="lead-filters__select"
        aria-label="Nguồn lead"
      >
        <option value="">Tất cả nguồn</option>
        {(Object.keys(LEAD_SOURCE_LABELS) as LeadSource[]).map((s) => (
          <option key={s} value={s}>
            {LEAD_SOURCE_LABELS[s]}
          </option>
        ))}
      </select>

      <input
        type="date"
        value={filters.date_from}
        onChange={(e) => update("date_from", e.target.value)}
        className="lead-filters__input"
        aria-label="Từ ngày"
      />
      <input
        type="date"
        value={filters.date_to}
        onChange={(e) => update("date_to", e.target.value)}
        className="lead-filters__input"
        aria-label="Đến ngày"
      />
    </div>
  );
}

interface TableProps {
  leads: Lead[];
}

export function LeadTable({ leads }: TableProps) {
  return (
    <div className="lead-table-wrap lead-table-wrap--desktop">
      <table className="lead-table">
        <thead>
          <tr>
            <th>Khách hàng</th>
            <th>SĐT</th>
            <th>Xe quan tâm</th>
            <th>Nguồn</th>
            <th>Trạng thái</th>
            <th>Thời gian</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id}>
              <td>{lead.buyer_name || "—"}</td>
              <td>
                {lead.buyer_phone ? (
                  <a href={`tel:${lead.buyer_phone}`} className="lead-table__phone">
                    {lead.buyer_phone}
                  </a>
                ) : (
                  "—"
                )}
              </td>
              <td className="lead-table__listing">
                {lead.listing ? (
                  <Link href={`/cars/${lead.listing.slug}`}>{lead.listing.title}</Link>
                ) : (
                  `#${lead.listing_id}`
                )}
              </td>
              <td>{LEAD_SOURCE_LABELS[lead.source]}</td>
              <td>
                <LeadStatusBadge status={lead.status} />
              </td>
              <td>{new Date(lead.created_at).toLocaleString("vi-VN")}</td>
              <td>
                <Link href={`/dashboard/leads/${lead.id}`} className="lead-table__link">
                  Chi tiết
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LeadCardList({ leads }: TableProps) {
  return (
    <div className="lead-cards lead-cards--mobile">
      {leads.map((lead) => (
        <article key={lead.id} className="lead-card">
          <div className="lead-card__head">
            <strong>{lead.buyer_name || "Khách ẩn danh"}</strong>
            <LeadStatusBadge status={lead.status} />
          </div>
          {lead.buyer_phone && (
            <a href={`tel:${lead.buyer_phone}`} className="lead-card__phone">
              {lead.buyer_phone}
            </a>
          )}
          <p className="lead-card__listing">
            {lead.listing?.title || `Tin #${lead.listing_id}`}
          </p>
          <p className="lead-card__meta">
            {LEAD_SOURCE_LABELS[lead.source]} · {new Date(lead.created_at).toLocaleDateString("vi-VN")}
          </p>
          <Link href={`/dashboard/leads/${lead.id}`} className="lead-card__link">
            Xem chi tiết
          </Link>
        </article>
      ))}
    </div>
  );
}
