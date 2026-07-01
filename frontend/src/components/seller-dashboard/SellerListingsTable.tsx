import Link from "next/link";
import type { SellerListingSummary } from "@/lib/types";
import { STATUS_LABELS, formatPrice } from "@/lib/types";

interface Props {
  listings: SellerListingSummary[];
}

function StatusBadge({ status }: { status: SellerListingSummary["status"] }) {
  const tone =
    status === "published"
      ? "published"
      : status === "pending_review"
        ? "pending"
        : status === "changes_requested"
          ? "changes_requested"
        : status === "rejected"
          ? "rejected"
          : status === "expired"
            ? "expired"
            : "default";

  return <span className={`seller-listing-status seller-listing-status--${tone}`}>{STATUS_LABELS[status]}</span>;
}

function PromotionLabel({ listing }: { listing: SellerListingSummary }) {
  if (listing.is_featured) return <span className="seller-promo seller-promo--featured">Nổi bật</span>;
  if (listing.is_boosted) return <span className="seller-promo seller-promo--boost">Đẩy tin</span>;
  if (listing.package_name) return <span className="seller-promo">{listing.package_name}</span>;
  return <span className="seller-promo seller-promo--muted">Tin thường</span>;
}

export default function SellerListingsTable({ listings }: Props) {
  if (listings.length === 0) {
    return (
      <div className="seller-listings-empty">
        <p>Bạn chưa có tin đăng nào.</p>
        <Link href="/dashboard/listings/new" className="seller-btn seller-btn--primary">
          Đăng tin đầu tiên
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="seller-listings-table-wrap">
        <table className="seller-listings-table">
          <thead>
            <tr>
              <th>Xe</th>
              <th>Giá</th>
              <th>Trạng thái</th>
              <th>Xem</th>
              <th>Liên hệ</th>
              <th>Gói QC</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l.id}>
                <td>
                  <div className="seller-listings-table__car">
                    {l.primary_image ? (
                      <img src={l.primary_image} alt="" className="seller-listings-table__thumb" />
                    ) : (
                      <div className="seller-listings-table__thumb seller-listings-table__thumb--empty" />
                    )}
                    <span className="seller-listings-table__title">{l.title}</span>
                  </div>
                </td>
                <td className="seller-listings-table__price">{formatPrice(l.price)}</td>
                <td>
                  <StatusBadge status={l.status} />
                </td>
                <td>{l.view_count.toLocaleString("vi-VN")}</td>
                <td>{l.total_contacts.toLocaleString("vi-VN")}</td>
                <td>
                  <PromotionLabel listing={l} />
                </td>
                <td>
                  <div className="seller-listings-table__actions">
                    {l.status === "published" && (
                      <Link href={`/cars/${l.slug}`} className="seller-link">
                        Xem
                      </Link>
                    )}
                    {l.status === "published" && (
                      <Link href={`/dashboard/listings/${l.id}/promote`} className="seller-link">
                        Đẩy tin
                      </Link>
                    )}
                    <Link href={`/dashboard/listings/${l.id}/promote`} className="seller-link">
                      Quản lý
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="seller-listings-cards">
        {listings.map((l) => (
          <article key={l.id} className="seller-listing-card">
            <div className="seller-listing-card__media">
              {l.primary_image ? (
                <img src={l.primary_image} alt="" />
              ) : (
                <div className="seller-listing-card__placeholder">Chưa có ảnh</div>
              )}
            </div>
            <div className="seller-listing-card__body">
              <h3 className="seller-listing-card__title">{l.title}</h3>
              <p className="seller-listing-card__price">{formatPrice(l.price)}</p>
              <div className="seller-listing-card__row">
                <StatusBadge status={l.status} />
                <PromotionLabel listing={l} />
              </div>
              <p className="seller-listing-card__stats">
                {l.view_count.toLocaleString("vi-VN")} lượt xem · {l.total_contacts} liên hệ
              </p>
              <div className="seller-listing-card__actions">
                {l.status === "published" && (
                  <Link href={`/cars/${l.slug}`} className="seller-btn seller-btn--ghost">
                    Xem tin
                  </Link>
                )}
                <Link href={`/dashboard/listings/${l.id}/promote`} className="seller-btn seller-btn--primary">
                  Quản lý
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
