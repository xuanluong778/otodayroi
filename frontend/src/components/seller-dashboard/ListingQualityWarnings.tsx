import Link from "next/link";
import type { ListingQualityWarning } from "@/lib/types";

interface Props {
  warnings: ListingQualityWarning[];
}

export default function ListingQualityWarnings({ warnings }: Props) {
  if (warnings.length === 0) return null;

  return (
    <section className="seller-warnings">
      <h2>Gợi ý cải thiện tin</h2>
      <ul className="seller-warnings__list">
        {warnings.map((w) => (
          <li
            key={`${w.listing_id}-${w.warning_type}`}
            className={`seller-warnings__item seller-warnings__item--${w.severity}`}
          >
            <p className="seller-warnings__title">{w.listing_title}</p>
            <p className="seller-warnings__msg">{w.message}</p>
            <Link
              href={`/dashboard/listings/${w.listing_id}/promote`}
              className="seller-warnings__link"
            >
              Quản lý tin
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
