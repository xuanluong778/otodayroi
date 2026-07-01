import Link from "next/link";

const ACTIONS = [
  { href: "/dashboard/listings/new", label: "Đăng tin mới", icon: "+", primary: true },
  { href: "/dashboard/salon", label: "Hồ sơ salon", icon: "S" },
  { href: "/dashboard/pricing", label: "Mua gói", icon: "₫" },
  { href: "/dashboard/leads", label: "Khách quan tâm", icon: "♥" },
] as const;

interface Props {
  promoteListingId?: number | null;
}

export default function SellerQuickActions({ promoteListingId }: Props) {
  return (
    <section className="seller-quick-actions">
      <h2 className="seller-quick-actions__title">Thao tác nhanh</h2>
      <div className="seller-quick-actions__grid">
        {ACTIONS.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className={`seller-quick-actions__item${"primary" in a && a.primary ? " is-primary" : ""}`}
          >
            <span className="seller-quick-actions__icon" aria-hidden>
              {a.icon}
            </span>
            <span>{a.label}</span>
          </Link>
        ))}
        {promoteListingId ? (
          <Link
            href={`/dashboard/listings/${promoteListingId}/promote`}
            className="seller-quick-actions__item"
          >
            <span className="seller-quick-actions__icon" aria-hidden>
              ↑
            </span>
            <span>Đẩy tin</span>
          </Link>
        ) : (
          <Link href="/dashboard/pricing" className="seller-quick-actions__item">
            <span className="seller-quick-actions__icon" aria-hidden>
              ↑
            </span>
            <span>Đẩy tin</span>
          </Link>
        )}
      </div>
    </section>
  );
}
