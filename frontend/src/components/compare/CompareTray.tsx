"use client";

import Link from "next/link";
import { useCompare } from "@/context/CompareContext";
import { formatPrice } from "@/lib/listingUtils";

export default function CompareTray() {
  const { items, removeFromCompare, clearCompare } = useCompare();

  if (items.length === 0) return null;

  const compareUrl = `/compare?ids=${items.map((i) => i.id).join(",")}`;

  return (
    <div className="compare-tray" role="region" aria-label="Xe đang so sánh">
      <div className="compare-tray__inner">
        <div className="compare-tray__list">
          {items.map((item) => (
            <div key={item.id} className="compare-tray__item">
              {item.imageUrl ? (
                <img src={item.imageUrl} alt="" className="compare-tray__thumb" />
              ) : (
                <div className="compare-tray__thumb compare-tray__thumb--empty" />
              )}
              <button
                type="button"
                className="compare-tray__remove"
                onClick={() => removeFromCompare(item.id)}
                aria-label={`Bỏ ${item.title}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="compare-tray__actions">
          <span className="compare-tray__count">{items.length} xe</span>
          <Link href={compareUrl} className="compare-tray__go">
            So sánh ngay
          </Link>
          <button type="button" className="compare-tray__clear" onClick={clearCompare}>
            Xóa
          </button>
        </div>
      </div>
      <p className="compare-tray__price-hint sr-only">
        {items.map((i) => `${i.title} ${formatPrice(i.price)}`).join(", ")}
      </p>
    </div>
  );
}
