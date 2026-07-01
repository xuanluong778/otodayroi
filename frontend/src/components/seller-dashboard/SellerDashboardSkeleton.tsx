export default function SellerDashboardSkeleton() {
  return (
    <div className="seller-dashboard seller-dashboard--loading">
      <div className="seller-skeleton seller-skeleton--title" />
      <div className="seller-stats">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="seller-skeleton seller-skeleton--stat" />
        ))}
      </div>
      <div className="seller-dashboard__layout">
        <div className="seller-skeleton seller-skeleton--block" />
        <div className="seller-skeleton seller-skeleton--block" />
      </div>
      <div className="seller-skeleton seller-skeleton--table" />
    </div>
  );
}
