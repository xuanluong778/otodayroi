"use client";

import { useCallback, useEffect, useState } from "react";
import AdminListingReviewModal from "@/components/admin/AdminListingReviewModal";
import AdminListingReviewTable from "@/components/admin/AdminListingReviewTable";
import AdminRejectReasonModal, { type ModerationAction } from "@/components/admin/AdminRejectReasonModal";
import { api, ApiError } from "@/lib/api";
import { PROVINCES, type AdminListing } from "@/lib/types";

type FilterPreset = "pending" | "low_score" | "duplicate" | "no_images" | "all";

const PRESETS: { id: FilterPreset; label: string }[] = [
  { id: "pending", label: "Chờ duyệt" },
  { id: "low_score", label: "Điểm thấp" },
  { id: "duplicate", label: "Nghi trùng" },
  { id: "no_images", label: "Thiếu ảnh" },
  { id: "all", label: "Tất cả chờ duyệt" },
];

export default function AdminPendingListingsPage() {
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [preset, setPreset] = useState<FilterPreset>("pending");
  const [sellerId, setSellerId] = useState("");
  const [province, setProvince] = useState("");
  const [reviewListing, setReviewListing] = useState<AdminListing | null>(null);
  const [moderationId, setModerationId] = useState<number | null>(null);
  const [moderationAction, setModerationAction] = useState<ModerationAction>("reject");
  const [moderationReason, setModerationReason] = useState("");

  const buildParams = useCallback(() => {
    const params: Record<string, string | number | boolean> = { page, limit: 20 };
    if (sellerId.trim()) params.seller_id = Number(sellerId);
    if (province) params.province = province;
    switch (preset) {
      case "low_score":
        params.quality_score_max = 45;
        break;
      case "duplicate":
        params.suspected_duplicate = true;
        break;
      case "no_images":
        params.has_images = false;
        break;
      default:
        break;
    }
    return params;
  }, [page, preset, sellerId, province]);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api
      .getPendingListings(buildParams())
      .then((res) => {
        setListings(res.items);
        setTotal(res.total);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Tải tin chờ duyệt thất bại"))
      .finally(() => setLoading(false));
  }, [buildParams]);

  useEffect(() => {
    load();
  }, [load]);

  const removeListing = (id: number) => {
    setListings((prev) => prev.filter((l) => l.id !== id));
    setTotal((t) => Math.max(0, t - 1));
    if (reviewListing?.id === id) setReviewListing(null);
  };

  const handleApprove = async (id: number) => {
    setActionLoading(true);
    setError("");
    try {
      await api.approveListing(id);
      removeListing(id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Duyệt thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  const openModeration = (id: number, action: ModerationAction) => {
    setModerationId(id);
    setModerationAction(action);
    setModerationReason("");
  };

  const handleModerationConfirm = async () => {
    if (!moderationId || moderationReason.trim().length < 5) return;
    setActionLoading(true);
    setError("");
    try {
      if (moderationAction === "reject") {
        await api.rejectListing(moderationId, moderationReason.trim());
      } else {
        await api.requestListingChanges(moderationId, moderationReason.trim());
      }
      removeListing(moderationId);
      setModerationId(null);
      setModerationReason("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Thao tác thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="admin-review-page">
      <header className="admin-review-page__head">
        <div>
          <h1 className="admin-page-title">Duyệt tin đăng</h1>
          <p className="admin-review-muted">
            {total} tin chờ xử lý · kiểm tra chất lượng trước khi xuất bản
          </p>
        </div>
      </header>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <div className="admin-filters admin-review-filters">
        <div className="admin-review-presets">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`admin-review-preset${preset === p.id ? " is-active" : ""}`}
              onClick={() => {
                setPreset(p.id);
                setPage(1);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <input
          type="number"
          placeholder="Seller ID"
          value={sellerId}
          onChange={(e) => {
            setSellerId(e.target.value);
            setPage(1);
          }}
        />
        <select
          value={province}
          onChange={(e) => {
            setProvince(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả tỉnh/thành</option>
          {PROVINCES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <AdminListingReviewTable
        listings={listings}
        loading={loading}
        actionLoading={actionLoading}
        onReview={setReviewListing}
        onApprove={handleApprove}
        onReject={(id) => openModeration(id, "reject")}
        onRequestChanges={(id) => openModeration(id, "request_changes")}
      />

      {totalPages > 1 && (
        <div className="admin-pagination">
          <button
            type="button"
            className="admin-btn admin-btn--outline"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
          >
            Trước
          </button>
          <span>
            Trang {page}/{totalPages}
          </span>
          <button
            type="button"
            className="admin-btn admin-btn--outline"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Sau
          </button>
        </div>
      )}

      <AdminListingReviewModal
        listing={reviewListing}
        open={reviewListing !== null}
        actionLoading={actionLoading}
        onClose={() => setReviewListing(null)}
        onApprove={handleApprove}
        onReject={(id) => openModeration(id, "reject")}
        onRequestChanges={(id) => openModeration(id, "request_changes")}
      />

      <AdminRejectReasonModal
        open={moderationId !== null}
        action={moderationAction}
        reason={moderationReason}
        onReasonChange={setModerationReason}
        onConfirm={handleModerationConfirm}
        onCancel={() => {
          setModerationId(null);
          setModerationReason("");
        }}
        loading={actionLoading}
      />
    </div>
  );
}
