import type { CarListing } from "@/lib/types";
import {
  MAINTENANCE_LABELS,
  REGISTRATION_LABELS,
  TRISTATE_LABELS,
} from "@/lib/carDetail";
import VerifiedSalonBadge from "@/components/salon/VerifiedSalonBadge";

function TrustRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "good" | "warn" | "bad" | "neutral";
}) {
  return (
    <div className={`car-trust__row car-trust__row--${tone ?? "neutral"}`}>
      <span className="car-trust__label">{label}</span>
      <span className="car-trust__value">{value}</span>
    </div>
  );
}

function triStateTone(status: CarListing["accident_history_status"]): "good" | "warn" | "bad" | "neutral" {
  if (status === "no") return "good";
  if (status === "yes") return "bad";
  return "neutral";
}

interface Props {
  car: CarListing;
}

export default function CarTrustInfo({ car }: Props) {
  const isSalon = car.seller?.seller_type === "salon";
  const isVerified =
    car.accident_history_status === "no" && car.flooded_status === "no";

  return (
    <section className="car-trust" aria-labelledby="car-trust-title">
      <h2 id="car-trust-title" className="car-section-title">
        Độ tin cậy
      </h2>
      <div className="car-trust__card">
        {car.seller?.is_verified_salon && (
          <div className="car-trust__badge car-trust__badge--verified-salon">
            <VerifiedSalonBadge verified slug={car.seller.salon_slug} />
          </div>
        )}
        {isSalon && !car.seller?.is_verified_salon && (
          <div className="car-trust__badge car-trust__badge--salon">
            Salon đối tác
          </div>
        )}
        {isVerified && (
          <div className="car-trust__badge car-trust__badge--verified">
            Đã xác minh cơ bản
          </div>
        )}

        <TrustRow
          label="Giấy tờ / đăng kiểm"
          value={
            car.registration_status
              ? REGISTRATION_LABELS[car.registration_status]
              : "Chưa cập nhật"
          }
          tone={car.registration_status === "valid" ? "good" : "neutral"}
        />
        {car.inspection_valid_until && (
          <TrustRow
            label="Đăng kiểm đến"
            value={new Date(car.inspection_valid_until).toLocaleDateString("vi-VN")}
            tone="neutral"
          />
        )}
        <TrustRow
          label="Lịch sử bảo dưỡng"
          value={
            car.maintenance_history_status
              ? MAINTENANCE_LABELS[car.maintenance_history_status]
              : "Chưa cập nhật"
          }
          tone={car.maintenance_history_status === "available" ? "good" : "neutral"}
        />
        <TrustRow
          label="Tai nạn"
          value={
            car.accident_history_status
              ? TRISTATE_LABELS[car.accident_history_status]
              : "Chưa xác minh"
          }
          tone={triStateTone(car.accident_history_status)}
        />
        <TrustRow
          label="Ngập nước"
          value={
            car.flooded_status ? TRISTATE_LABELS[car.flooded_status] : "Chưa xác minh"
          }
          tone={triStateTone(car.flooded_status)}
        />
      </div>
    </section>
  );
}
