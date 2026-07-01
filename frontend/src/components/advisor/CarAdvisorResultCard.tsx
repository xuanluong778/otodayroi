import Link from "next/link";
import { formatPrice, getListingImage, getListingSubtitle } from "@/lib/listingUtils";
import type { CarListing } from "@/lib/types";

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "").replace(/^0/, "84");
}

interface Props {
  car: CarListing;
  reason: string;
}

export default function CarAdvisorResultCard({ car, reason }: Props) {
  const image = getListingImage(car);
  const phone = car.seller?.phone;
  const zalo = car.seller?.zalo_phone || car.seller?.phone;

  return (
    <article className="car-advisor-card">
      <Link href={`/cars/${car.slug}`} className="car-advisor-card__media">
        {image ? (
          <img src={image} alt={car.title} className="car-advisor-card__image" loading="lazy" />
        ) : (
          <div className="car-advisor-card__placeholder">Chưa có ảnh</div>
        )}
      </Link>
      <div className="car-advisor-card__body">
        <h4 className="car-advisor-card__title">
          <Link href={`/cars/${car.slug}`}>{car.title}</Link>
        </h4>
        <p className="car-advisor-card__meta">{getListingSubtitle(car)}</p>
        <p className="car-advisor-card__price">{formatPrice(car.price)}</p>
        {reason && <p className="car-advisor-card__reason">{reason}</p>}
        <div className="car-advisor-card__actions">
          <Link href={`/cars/${car.slug}`} className="car-advisor-card__btn car-advisor-card__btn--detail">
            Chi tiết
          </Link>
          {phone && (
            <a href={`tel:${phone}`} className="car-advisor-card__btn car-advisor-card__btn--call">
              Gọi
            </a>
          )}
          {zalo && (
            <a
              href={`https://zalo.me/${normalizePhone(zalo)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="car-advisor-card__btn car-advisor-card__btn--zalo"
            >
              Zalo
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
