export default function CarDetailLoading() {
  return (
    <div className="car-detail-page car-detail-page--loading">
      <div className="car-detail-skeleton car-detail-skeleton--breadcrumb" />
      <div className="car-detail-page__hero">
        <div className="car-detail-skeleton car-detail-skeleton--gallery" />
        <div className="car-detail-skeleton car-detail-skeleton--info" />
      </div>
      <p className="car-detail-loading-text">Đang tải thông tin xe...</p>
    </div>
  );
}
