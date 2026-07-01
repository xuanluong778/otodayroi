import type { SellerDashboardStats } from "@/lib/types";

interface Props {
  stats: SellerDashboardStats;
}

export default function SellerStatsCards({ stats }: Props) {
  const items = [
    { label: "Tin đang đăng", value: stats.active_listings, hint: "Đã xuất bản" },
    { label: "Chờ duyệt", value: stats.pending_listings },
    { label: "Đã xuất bản", value: stats.published_listings },
    { label: "Hết hạn / sắp hết", value: stats.expired_or_expiring, warn: stats.expired_or_expiring > 0 },
    { label: "Lượt xem", value: stats.total_views.toLocaleString("vi-VN") },
    {
      label: "Gọi / Zalo / LH",
      value: stats.total_engagement.toLocaleString("vi-VN"),
      hint: `${stats.total_phone_clicks} gọi · ${stats.total_zalo_clicks} Zalo`,
    },
    { label: "Lead mới", value: stats.new_leads, accent: stats.new_leads > 0 },
  ];

  return (
    <div className="seller-stats">
      {items.map((item) => (
        <div
          key={item.label}
          className={`seller-stat${item.warn ? " seller-stat--warn" : ""}${item.accent ? " seller-stat--accent" : ""}`}
        >
          <span className="seller-stat__value">{item.value}</span>
          <span className="seller-stat__label">{item.label}</span>
          {item.hint && <span className="seller-stat__hint">{item.hint}</span>}
        </div>
      ))}
    </div>
  );
}
