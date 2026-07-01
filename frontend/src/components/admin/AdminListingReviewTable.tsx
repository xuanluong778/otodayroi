"use client";

import ListingQualityBadge from "@/components/admin/ListingQualityBadge";
import type { AdminListing } from "@/lib/types";
import { formatPrice, STATUS_LABELS } from "@/lib/types";
import { getListingImage } from "@/lib/listingUtils";

interface Props {
  listings: AdminListing[];
  loading?: boolean;
  actionLoading?: boolean;
  onReview: (listing: AdminListing) => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  onRequestChanges: (id: number) => void;
}

function WarningChips({ listing }: { listing: AdminListing }) {
  const warnings = listing.quality_warnings.slice(0, 2);
  if (warnings.length === 0) return <span className="admin-review-muted">—</span>;
  return (
    <ul className="admin-review-warnings">
      {warnings.map((w) => (
        <li key={w.warning_type} className={`admin-review-warnings__item--${w.severity}`}>
          {w.message}
        </li>
      ))}
      {listing.quality_warnings.length > 2 && (
        <li className="admin-review-warnings__more">+{listing.quality_warnings.length - 2} cảnh báo</li>
      )}
    </ul>
  );
}

function SellerLabel({ listing }: { listing: AdminListing }) {
  const name = listing.seller?.company_name || listing.seller?.full_name || listing.seller_email || `#${listing.seller_id}`;
  return (
    <span>
      {name}
      {listing.suspected_duplicate && (
        <span className="admin-review-flag" title="Nghi ngờ trùng tin">
          Trùng?
        </span>
      )}
    </span>
  );
}

export default function AdminListingReviewTable({
  listings,
  loading,
  actionLoading,
  onReview,
  onApprove,
  onReject,
  onRequestChanges,
}: Props) {
  if (loading) {
    return <div className="admin-review-skeleton">Đang tải danh sách tin chờ duyệt…</div>;
  }

  if (listings.length === 0) {
    return (
      <div className="admin-card admin-alert--empty">
        <p>Không có tin phù hợp bộ lọc.</p>
        <p className="admin-review-muted">Thử đổi bộ lọc hoặc quay lại sau khi seller đăng tin mới.</p>
      </div>
    );
  }

  return (
    <>
      <div className="admin-review-table-wrap">
        <table className="admin-table admin-review-table">
          <thead>
            <tr>
              <th>Xe</th>
              <th>Seller</th>
              <th>Giá</th>
              <th>Tỉnh</th>
              <th>Điểm</th>
              <th>Cảnh báo</th>
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => {
              const image = l.primary_image || getListingImage(l);
              return (
                <tr key={l.id}>
                  <td>
                    <button type="button" className="admin-review-car" onClick={() => onReview(l)}>
                      {image ? (
                        <img src={image} alt="" className="admin-review-car__img" />
                      ) : (
                        <div className="admin-review-car__img admin-review-car__img--empty" />
                      )}
                      <span className="admin-review-car__title">{l.title}</span>
                    </button>
                  </td>
                  <td>
                    <SellerLabel listing={l} />
                  </td>
                  <td className="admin-review-price">{formatPrice(l.price)}</td>
                  <td>{l.province}</td>
                  <td>
                    <ListingQualityBadge score={l.quality_score} />
                  </td>
                  <td className="admin-review-warnings-cell">
                    <WarningChips listing={l} />
                  </td>
                  <td>
                    <span className="admin-badge admin-badge--pending">{STATUS_LABELS[l.status]}</span>
                  </td>
                  <td>
                    <div className="admin-review-actions">
                      <button
                        type="button"
                        className="admin-btn admin-btn--success"
                        disabled={actionLoading}
                        onClick={() => onApprove(l.id)}
                      >
                        Duyệt
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn--muted"
                        disabled={actionLoading}
                        onClick={() => onRequestChanges(l.id)}
                      >
                        Yêu cầu sửa
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger"
                        disabled={actionLoading}
                        onClick={() => onReject(l.id)}
                      >
                        Từ chối
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={() => onReview(l)}
                      >
                        Chi tiết
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="admin-review-cards">
        {listings.map((l) => {
          const image = l.primary_image || getListingImage(l);
          return (
            <article key={l.id} className="admin-review-card">
              <div className="admin-review-card__media">
                {image ? <img src={image} alt="" /> : <div className="admin-review-card__placeholder" />}
              </div>
              <div className="admin-review-card__body">
                <div className="admin-review-card__head">
                  <h3>{l.title}</h3>
                  <ListingQualityBadge score={l.quality_score} compact />
                </div>
                <p className="admin-review-card__meta">
                  <SellerLabel listing={l} /> · {l.province}
                </p>
                <p className="admin-review-card__price">{formatPrice(l.price)}</p>
                <WarningChips listing={l} />
                <div className="admin-review-card__actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn--success"
                    disabled={actionLoading}
                    onClick={() => onApprove(l.id)}
                  >
                    Duyệt
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn--outline"
                    disabled={actionLoading}
                    onClick={() => onReview(l)}
                  >
                    Chi tiết
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
