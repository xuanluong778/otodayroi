"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { getListingImage } from "@/lib/listingUtils";
import {
  CONDITION_LABELS,
  FUEL_LABELS,
  STATUS_LABELS,
  TRANSMISSION_LABELS,
  formatPrice,
} from "@/lib/types";

export default function AdminListingDetailPage({ params }: { params: { id: string } }) {
  const [listing, setListing] = useState<Awaited<ReturnType<typeof api.getAdminListing>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getAdminListing(Number(params.id))
      .then(setListing)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Không tải được tin"))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <p>Đang tải...</p>;
  if (error || !listing) return <div className="admin-alert admin-alert--error">{error || "Không tìm thấy tin"}</div>;

  const image = getListingImage(listing);

  return (
    <div>
      <Link href="/admin/listings/pending" className="admin-btn admin-btn--outline" style={{ marginBottom: 16 }}>
        ← Quay lại
      </Link>
      <h1 className="admin-page-title">{listing.title}</h1>

      <div className="admin-card" style={{ padding: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(200px, 320px) 1fr", gap: 24 }}>
          {image ? (
            <img src={image} alt={listing.title} style={{ width: "100%", borderRadius: 12, objectFit: "cover" }} />
          ) : (
            <div style={{ background: "#eef2f7", borderRadius: 12, aspectRatio: "4/3" }} />
          )}
          <div>
            <p style={{ fontSize: "1.5rem", fontWeight: 800, color: "#d32f2f", margin: "0 0 12px" }}>
              {formatPrice(listing.price)}
            </p>
            <p>
              <strong>Trạng thái:</strong> {STATUS_LABELS[listing.status]}
            </p>
            <p>
              <strong>Hãng / Dòng:</strong> {listing.brand?.name} {listing.model?.name}
            </p>
            <p>
              <strong>Năm:</strong> {listing.year}
            </p>
            <p>
              <strong>Km:</strong> {listing.mileage?.toLocaleString("vi-VN") ?? "—"}
            </p>
            <p>
              <strong>Tình trạng:</strong> {CONDITION_LABELS[listing.condition]}
            </p>
            <p>
              <strong>Hộp số:</strong> {TRANSMISSION_LABELS[listing.transmission]}
            </p>
            <p>
              <strong>Nhiên liệu:</strong> {FUEL_LABELS[listing.fuel_type]}
            </p>
            <p>
              <strong>Khu vực:</strong> {listing.province}
            </p>
            <p>
              <strong>Người đăng:</strong> {listing.seller?.full_name}
              {listing.seller?.phone ? ` · ${listing.seller.phone}` : ""}
            </p>
            {listing.rejection_reason && (
              <p style={{ color: "#c62828" }}>
                <strong>Lý do từ chối:</strong> {listing.rejection_reason}
              </p>
            )}
          </div>
        </div>
        {listing.description && (
          <div style={{ marginTop: 24 }}>
            <h2 style={{ fontSize: "1rem", marginBottom: 8 }}>Mô tả</h2>
            <p style={{ whiteSpace: "pre-wrap", color: "#5a6b7d" }}>{listing.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}
