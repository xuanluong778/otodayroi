import Link from "next/link";
import { SELLER_TYPE_LABELS, type CarListing } from "@/lib/types";
import { getSellerDisplayName } from "@/lib/listingUtils";
import VerifiedSalonBadge from "@/components/salon/VerifiedSalonBadge";

interface Props {
  car: CarListing;
  className?: string;
}

export default function SellerContactCard({ car, className = "" }: Props) {
  const seller = car.seller;
  if (!seller) return null;

  const isSalon = seller.seller_type === "salon";
  const displayName = seller.salon_name || getSellerDisplayName(car);

  return (
    <div className={`seller-card ${className}`.trim()}>
      <div className="seller-card__avatar" aria-hidden>
        {isSalon ? "S" : displayName.charAt(0).toUpperCase()}
      </div>
      <div className="seller-card__body">
        <p className="seller-card__name">
          {seller.salon_slug ? (
            <Link href={`/salons/${seller.salon_slug}`}>{displayName}</Link>
          ) : (
            displayName
          )}
        </p>
        <p className="seller-card__type">
          {isSalon ? (
            <>
              <span className="seller-card__badge seller-card__badge--salon">Salon ô tô</span>
              <VerifiedSalonBadge verified={seller.is_verified_salon} slug={seller.salon_slug} compact />
            </>
          ) : (
            SELLER_TYPE_LABELS.individual
          )}
        </p>
        {seller.phone && <p className="seller-card__phone">{seller.phone}</p>}
        <p className="seller-card__meta">{car.province}</p>
      </div>
    </div>
  );
}
