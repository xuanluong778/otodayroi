import type { LeadStats } from "@/lib/types";

interface Props {
  stats: LeadStats;
}

export default function LeadStatsCards({ stats }: Props) {
  const cards = [
    { label: "Tổng lead", value: stats.total, className: "lead-stat--total" },
    { label: "Lead mới", value: stats.new, className: "lead-stat--new" },
    { label: "Đã gọi", value: stats.contacted, className: "lead-stat--contacted" },
    { label: "Đã bán", value: stats.sold, className: "lead-stat--sold" },
    { label: "Tỷ lệ chuyển đổi", value: `${stats.conversion_rate}%`, className: "lead-stat--rate" },
  ];

  return (
    <div className="lead-stats">
      {cards.map((c) => (
        <div key={c.label} className={`lead-stat ${c.className}`}>
          <span className="lead-stat__value">{c.value}</span>
          <span className="lead-stat__label">{c.label}</span>
        </div>
      ))}
    </div>
  );
}
