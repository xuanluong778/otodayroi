import Link from "next/link";
import { CarListing, CONDITION_LABELS, formatPrice } from "@/lib/types";
import PromotionBadges from "@/components/payments/PromotionBadges";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import CompareButton from "@/components/compare/CompareButton";
import VerifiedSalonBadge from "@/components/salon/VerifiedSalonBadge";
import ListingImage from "@/components/ui/ListingImage";
import { getListingImage } from "@/lib/listingUtils";

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "").replace(/^0/, "84");
}

export default function CarCard({ car }: { car: CarListing }) {
  const image = car.images.find((i) => i.is_primary) || car.images[0];
  const phone = car.seller?.phone;
  const zalo = car.seller?.zalo_phone || car.seller?.phone;

  return (
    <article className="car-card">
      <div className="car-card__media-wrap">
        <Link href={`/cars/${car.slug}`} className="car-card__media">
          {image ? (
            <ListingImage src={image.url} alt={car.title} fill className="car-card__image" />
          ) : (
            <div className="car-card__placeholder">Chưa có ảnh</div>
          )}
          <div className="car-card__badges">
            <PromotionBadges car={car} />
            <VerifiedSalonBadge
              verified={car.seller?.is_verified_salon}
              slug={car.seller?.salon_slug}
              compact
            />
          </div>
        </Link>
        <div className="car-card__toolbar">
          <FavoriteButton
            listingId={car.id}
            slug={car.slug}
            title={car.title}
            price={car.price}
            imageUrl={getListingImage(car)}
            size="sm"
          />
          <CompareButton car={car} variant="icon" />
        </div>
      </div>

      <div className="car-card__body">
        <Link href={`/cars/${car.slug}`} className="car-card__title">
          {car.title}
        </Link>
        <p className="car-card__price">{formatPrice(car.price)}</p>
        <div className="car-card__meta">
          <span className="car-card__meta-pill">{car.year}</span>
          {car.mileage != null && (
            <span className="car-card__meta-pill">{car.mileage.toLocaleString("vi-VN")} km</span>
          )}
          <span className="car-card__meta-pill">{car.province}</span>
          <span className="car-card__meta-pill car-card__meta-pill--muted">
            {CONDITION_LABELS[car.condition]}
          </span>
        </div>

        <div className="car-card__footer">
          <div className="car-card__actions">
            <Link href={`/cars/${car.slug}`} className="car-card__cta car-card__cta--detail">
              Chi tiết
            </Link>
            {phone && (
              <a href={`tel:${phone}`} className="car-card__cta car-card__cta--call">
                Gọi
              </a>
            )}
            {zalo && (
              <a
                href={`https://zalo.me/${normalizePhone(zalo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="car-card__cta car-card__cta--zalo"
              >
                Zalo
              </a>
            )}
          </div>
          <div className="car-card__footer-compare">
            <CompareButton car={car} />
          </div>
        </div>
      </div>
    </article>
  );
}
