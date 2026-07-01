import type { ReactNode } from "react";
import Link from "next/link";
import {
  BODY_TYPE_LABELS,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  type BodyTypeKey,
  type CompareListingItem,
} from "@/lib/types";
import { normalizePhoneForZalo } from "@/lib/carDetail";
import { formatPrice } from "@/lib/listingUtils";

interface Props {
  items: CompareListingItem[];
}

type Row = {
  label: string;
  render: (item: CompareListingItem) => ReactNode;
};

function formatMileage(km: number | null): string {
  if (km == null) return "—";
  return `${km.toLocaleString("vi-VN")} km`;
}

export default function CompareTable({ items }: Props) {
  if (items.length === 0) {
    return (
      <div className="compare-table-empty">
        <p>Chưa có xe để so sánh.</p>
        <Link href="/cars" className="car-cta car-cta--interest">
          Tìm xe
        </Link>
      </div>
    );
  }

  const rows: Row[] = [
    {
      label: "Ảnh",
      render: (item) =>
        item.primary_image ? (
          <Link href={`/cars/${item.slug}`}>
            <img src={item.primary_image} alt={item.title} className="compare-table__image" />
          </Link>
        ) : (
          <span className="compare-table__no-img">Chưa có ảnh</span>
        ),
    },
    {
      label: "Tên xe",
      render: (item) => (
        <Link href={`/cars/${item.slug}`} className="compare-table__title">
          {item.title}
        </Link>
      ),
    },
    { label: "Giá", render: (item) => <strong className="compare-table__price">{formatPrice(item.price)}</strong> },
    { label: "Năm", render: (item) => item.year },
    { label: "Số km", render: (item) => formatMileage(item.mileage) },
    { label: "Hộp số", render: (item) => TRANSMISSION_LABELS[item.transmission] },
    { label: "Nhiên liệu", render: (item) => FUEL_LABELS[item.fuel_type] },
    {
      label: "Kiểu dáng",
      render: (item) => (item.body_type ? BODY_TYPE_LABELS[item.body_type as BodyTypeKey] : "—"),
    },
    { label: "Tỉnh/thành", render: (item) => item.province },
    {
      label: "Người bán",
      render: (item) => {
        const name = item.seller?.company_name || item.seller?.full_name || "—";
        return <span>{name}</span>;
      },
    },
    {
      label: "Liên hệ",
      render: (item) => {
        const phone = item.seller?.phone;
        const zalo = item.seller?.zalo_phone || item.seller?.phone;
        return (
          <div className="compare-table__ctas">
            {phone && (
              <a href={`tel:${phone}`} className="car-cta car-cta--call car-cta--sm">
                Gọi
              </a>
            )}
            {zalo && (
              <a
                href={`https://zalo.me/${normalizePhoneForZalo(zalo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="car-cta car-cta--zalo car-cta--sm"
              >
                Zalo
              </a>
            )}
            <Link href={`/cars/${item.slug}`} className="car-cta car-cta--interest car-cta--sm">
              Chi tiết
            </Link>
          </div>
        );
      },
    },
  ];

  return (
    <div className="compare-table-scroll">
      <table className="compare-table">
        <thead>
          <tr>
            <th className="compare-table__label-col">Tiêu chí</th>
            {items.map((item) => (
              <th key={item.id} className="compare-table__car-col">
                <span className="sr-only">{item.title}</span>
                {item.brand_name && <span className="compare-table__brand">{item.brand_name}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="compare-table__label-col">
                {row.label}
              </th>
              {items.map((item) => (
                <td key={`${row.label}-${item.id}`} className="compare-table__car-col">
                  {row.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
