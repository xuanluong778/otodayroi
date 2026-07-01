import Link from "next/link";
import "@/styles/car-detail.css";

export default function CarNotFound() {
  return (
    <div className="car-detail-page car-detail-page--empty">
      <h1>Không tìm thấy tin đăng</h1>
      <p>Tin có thể đã hết hạn hoặc bị gỡ bỏ.</p>
      <Link href="/cars" className="car-cta car-cta--interest">
        Xem xe đang bán
      </Link>
    </div>
  );
}
