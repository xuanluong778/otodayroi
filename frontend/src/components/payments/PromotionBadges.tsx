import { CarListing, isPromotionActive } from "@/lib/types";

export default function PromotionBadges({ car }: { car: CarListing }) {
  const featured = isPromotionActive(car.featured_until);
  const boosted = isPromotionActive(car.boost_until);

  if (!featured && !boosted) return null;

  return (
    <div className="flex flex-wrap gap-1">
      {featured && (
        <span className="rounded bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white">Nổi bật</span>
      )}
      {boosted && (
        <span className="rounded bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">Đẩy tin</span>
      )}
    </div>
  );
}
