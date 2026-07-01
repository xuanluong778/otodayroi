import {
  BODY_TYPE_LABELS,
  CONDITION_LABELS,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  type BodyTypeKey,
  type CarListing,
} from "@/lib/types";
import { ORIGIN_LABELS, formatMileage } from "@/lib/carDetail";

export interface SpecItem {
  label: string;
  value: string;
}

export function buildCarSpecs(car: CarListing): SpecItem[] {
  const items: SpecItem[] = [
    { label: "Hãng xe", value: car.brand?.name ?? "—" },
    { label: "Dòng xe", value: car.model?.name ?? "—" },
    { label: "Phiên bản", value: car.trim || "—" },
    { label: "Năm sản xuất", value: String(car.year) },
    { label: "Số km đã đi", value: formatMileage(car.mileage) },
    { label: "Nhiên liệu", value: FUEL_LABELS[car.fuel_type] },
    { label: "Hộp số", value: TRANSMISSION_LABELS[car.transmission] },
    {
      label: "Kiểu dáng",
      value: car.body_type ? BODY_TYPE_LABELS[car.body_type as BodyTypeKey] : "—",
    },
    { label: "Màu sắc", value: car.color || "—" },
    { label: "Số chỗ", value: car.seats ? `${car.seats} chỗ` : "—" },
    {
      label: "Xuất xứ",
      value: car.origin ? ORIGIN_LABELS[car.origin] : "—",
    },
    { label: "Tình trạng", value: CONDITION_LABELS[car.condition] },
    { label: "Tỉnh/thành", value: car.province },
  ];
  return items;
}

interface Props {
  car: CarListing;
}

export default function CarSpecsGrid({ car }: Props) {
  const specs = buildCarSpecs(car);

  return (
    <section className="car-specs" aria-labelledby="car-specs-title">
      <h2 id="car-specs-title" className="car-section-title">
        Thông số kỹ thuật
      </h2>
      <dl className="car-specs__grid">
        {specs.map((spec) => (
          <div key={spec.label} className="car-specs__item">
            <dt>{spec.label}</dt>
            <dd>{spec.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
