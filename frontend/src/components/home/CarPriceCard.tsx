import Link from "next/link";
import { getListingImage, getListingSubtitle } from "@/lib/listingUtils";
import PromotionBadges from "@/components/payments/PromotionBadges";
import type { CarListing } from "@/lib/types";
import { formatPrice } from "@/lib/types";

interface Props {
  car: CarListing;
}

export default function CarPriceCard({ car }: Props) {
  const image = getListingImage(car);

  return (
    <article className="price-card">
      <Link href={`/cars/${car.slug}`} className="price-card__image-wrap">
        {image ? (
          <img src={image} alt={car.title} className="price-card__image" loading="lazy" />
        ) : (
          <div className="price-card__image-placeholder">Chưa có ảnh</div>
        )}
        <div className="price-card__badges">
          <PromotionBadges car={car} />
        </div>
      </Link>
      <div className="price-card__body">
        <h3 className="price-card__title">
          <Link href={`/cars/${car.slug}`}>{car.title}</Link>
        </h3>
        <p className="price-card__meta">{getListingSubtitle(car)}</p>
        <p className="price-card__price">{formatPrice(car.price)}</p>
        <Link href={`/cars/${car.slug}`} className="price-card__link">
          Xem chi tiết »
        </Link>
      </div>
    </article>
  );
}
