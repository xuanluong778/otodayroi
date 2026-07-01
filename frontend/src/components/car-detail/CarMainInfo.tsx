"use client";

import {
  CONDITION_LABELS,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  type CarListing,
} from "@/lib/types";
import { formatMileage, getCarLocation, normalizePhoneForZalo } from "@/lib/carDetail";
import { formatPrice } from "@/lib/listingUtils";
import PromotionBadges from "@/components/payments/PromotionBadges";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import CompareButton from "@/components/compare/CompareButton";
import SellerContactCard from "./SellerContactCard";
import { getListingImage } from "@/lib/listingUtils";

interface Props {
  car: CarListing;
  onPhoneClick: () => void;
  onZaloClick: () => void;
  onInterestClick: () => void;
}

export default function CarMainInfo({ car, onPhoneClick, onZaloClick, onInterestClick }: Props) {
  const phone = car.seller?.phone;
  const zalo = car.seller?.zalo_phone || car.seller?.phone;

  return (
    <div className="car-main-info">
      <div className="car-main-info__badges">
        <PromotionBadges car={car} />
      </div>
      <div className="car-main-info__top-actions">
        <FavoriteButton
          listingId={car.id}
          slug={car.slug}
          title={car.title}
          price={car.price}
          imageUrl={getListingImage(car)}
        />
        <CompareButton car={car} />
      </div>
      <h1 className="car-main-info__title">{car.title}</h1>
      <p className="car-main-info__price">{formatPrice(car.price)}</p>
      <p className="car-main-info__location">{getCarLocation(car)}</p>

      <ul className="car-main-info__highlights">
        <li><strong>{car.year}</strong> <span>Năm SX</span></li>
        <li><strong>{formatMileage(car.mileage)}</strong> <span>Odo</span></li>
        <li><strong>{TRANSMISSION_LABELS[car.transmission]}</strong> <span>Hộp số</span></li>
        <li><strong>{FUEL_LABELS[car.fuel_type]}</strong> <span>Nhiên liệu</span></li>
        <li><strong>{CONDITION_LABELS[car.condition]}</strong> <span>Tình trạng</span></li>
      </ul>

      <div className="car-main-info__actions car-main-info__actions--desktop">
        {phone && (
          <a href={`tel:${phone}`} className="car-cta car-cta--call" onClick={onPhoneClick}>
            Gọi ngay
          </a>
        )}
        {zalo && (
          <a
            href={`https://zalo.me/${normalizePhoneForZalo(zalo)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="car-cta car-cta--zalo"
            onClick={onZaloClick}
          >
            Zalo
          </a>
        )}
        <button type="button" className="car-cta car-cta--interest" onClick={onInterestClick}>
          Quan tâm
        </button>
      </div>

      <SellerContactCard car={car} className="car-main-info__seller" />
    </div>
  );
}
