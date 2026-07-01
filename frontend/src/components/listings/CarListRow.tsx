import Link from "next/link";
import {
  CONDITION_LABELS,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  formatPrice,
  type CarListing,
} from "@/lib/types";
import { getListingImage, getListingSubtitle, getSellerDisplayName } from "@/lib/listingUtils";

interface Props {
  car: CarListing;
}

export default function CarListRow({ car }: Props) {
  const image = getListingImage(car);
  const phone = car.seller?.phone;
  const sellerName = getSellerDisplayName(car);

  return (
    <article className="car-list-row">
      <Link href={`/cars/${car.slug}`} className="car-list-row__image-wrap">
        {image ? (
          <img src={image} alt={car.title} className="car-list-row__image" loading="lazy" />
        ) : (
          <div className="car-list-row__image-placeholder">Chưa có ảnh</div>
        )}
      </Link>

      <div className="car-list-row__content">
        <h2 className="car-list-row__title">
          <Link href={`/cars/${car.slug}`}>{car.title}</Link>
        </h2>
        <p className="car-list-row__subtitle">{getListingSubtitle(car)}</p>

        <ul className="car-list-row__specs">
          <li>{car.mileage != null ? `${car.mileage.toLocaleString("vi-VN")} km` : "—"}</li>
          <li>{FUEL_LABELS[car.fuel_type]}</li>
          <li>{TRANSMISSION_LABELS[car.transmission]}</li>
          <li>{CONDITION_LABELS[car.condition]}</li>
        </ul>

        <p className="car-list-row__price">{formatPrice(car.price)}</p>

        <div className="car-list-row__seller">
          <span className="car-list-row__seller-name">{sellerName}</span>
          <span className="car-list-row__seller-loc">{car.province}</span>
          {phone && <span className="car-list-row__seller-phone">{phone}</span>}
        </div>
      </div>

      <div className="car-list-row__actions">
        {phone ? (
          <a href={`tel:${phone}`} className="car-list-row__call">
            Gọi ngay
          </a>
        ) : (
          <Link href={`/cars/${car.slug}`} className="car-list-row__call car-list-row__call--muted">
            Xem tin
          </Link>
        )}
      </div>
    </article>
  );
}
