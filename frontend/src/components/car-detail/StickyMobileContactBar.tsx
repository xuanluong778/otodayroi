"use client";

import { normalizePhoneForZalo } from "@/lib/carDetail";
import { formatPrice } from "@/lib/listingUtils";
import type { CarListing } from "@/lib/types";

interface Props {
  car: CarListing;
  onPhoneClick: () => void;
  onZaloClick: () => void;
  onInterestClick: () => void;
}

export default function StickyMobileContactBar({
  car,
  onPhoneClick,
  onZaloClick,
  onInterestClick,
}: Props) {
  const phone = car.seller?.phone;
  const zalo = car.seller?.zalo_phone || car.seller?.phone;

  return (
    <div className="sticky-contact" role="region" aria-label="Liên hệ nhanh">
      <div className="sticky-contact__price">{formatPrice(car.price)}</div>
      <div className="sticky-contact__actions">
        {phone && (
          <a href={`tel:${phone}`} className="car-cta car-cta--call car-cta--sm" onClick={onPhoneClick}>
            Gọi
          </a>
        )}
        {zalo && (
          <a
            href={`https://zalo.me/${normalizePhoneForZalo(zalo)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="car-cta car-cta--zalo car-cta--sm"
            onClick={onZaloClick}
          >
            Zalo
          </a>
        )}
        <button type="button" className="car-cta car-cta--interest car-cta--sm" onClick={onInterestClick}>
          Quan tâm
        </button>
      </div>
    </div>
  );
}
