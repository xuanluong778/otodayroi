import Link from "next/link";
import type { SellerPackageStatus } from "@/lib/types";

const TIER_LABELS: Record<string, string> = {
  free: "Free",
  basic_seller: "Basic Seller",
  salon_pro: "Salon Pro",
  salon_vip: "Salon VIP",
};

interface Props {
  packageStatus: SellerPackageStatus;
}

function FeatureFlag({ enabled, label }: { enabled?: boolean; label: string }) {
  return (
    <li className={enabled ? "seller-package-card__feature--on" : "seller-package-card__feature--off"}>
      {enabled ? "✓" : "—"} {label}
    </li>
  );
}

export default function SellerPackageCard({ packageStatus }: Props) {
  const {
    tier,
    has_subscription,
    package_name,
    remaining_listings,
    max_listings,
    used_listings,
    days_remaining,
    ends_at,
    boost_credits_remaining,
    monthly_boost_credits,
    can_use_lead_crm,
    can_create_salon_page,
    can_show_verified_badge,
    has_basic_stats,
    has_advanced_lead_reports,
    max_images_per_listing,
  } = packageStatus;

  const tierLabel = TIER_LABELS[tier || "free"] || package_name || "Free";

  return (
    <section className="seller-package-card">
      <div className="seller-package-card__head">
        <h2>Gói dịch vụ</h2>
        <span className="seller-package-card__badge">{tierLabel}</span>
      </div>

      <dl className="seller-package-card__metrics">
        <div>
          <dt>Tin đang dùng</dt>
          <dd>
            {used_listings ?? 0}
            {max_listings != null ? ` / ${max_listings}` : ""}
            {remaining_listings != null && (
              <span className="seller-package-card__hint"> (còn {remaining_listings})</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Đẩy tin/tháng</dt>
          <dd>
            {boost_credits_remaining ?? 0}
            {monthly_boost_credits != null && monthly_boost_credits > 0
              ? ` / ${monthly_boost_credits}`
              : ""}
          </dd>
        </div>
        {has_subscription && days_remaining != null && (
          <div>
            <dt>Còn lại</dt>
            <dd>{days_remaining} ngày</dd>
          </div>
        )}
        {ends_at && has_subscription && (
          <div>
            <dt>Hết hạn</dt>
            <dd>{new Date(ends_at).toLocaleDateString("vi-VN")}</dd>
          </div>
        )}
      </dl>

      <ul className="seller-package-card__features">
        <FeatureFlag enabled={has_basic_stats} label="Thống kê cơ bản" />
        <FeatureFlag enabled={can_create_salon_page} label="Trang salon" />
        <FeatureFlag enabled={can_use_lead_crm} label="CRM lead" />
        <FeatureFlag enabled={can_show_verified_badge} label="Badge xác minh (khi admin duyệt)" />
        <FeatureFlag enabled={has_advanced_lead_reports} label="Báo cáo lead nâng cao" />
        {max_images_per_listing != null && (
          <li>Tối đa {max_images_per_listing} ảnh/tin</li>
        )}
      </ul>

      <div className="seller-package-card__actions">
        <Link href="/dashboard/pricing" className="seller-btn seller-btn--primary">
          {has_subscription && tier !== "free" ? "Nâng cấp / mua thêm" : "Xem gói dịch vụ"}
        </Link>
      </div>
    </section>
  );
}
