import { ListingPackage, formatPrice } from "@/lib/types";

interface Props {
  pkg: ListingPackage;
  selected?: boolean;
  onSelect?: () => void;
}

export default function PackageCard({ pkg, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-xl border p-5 text-left transition ${
        selected ? "border-blue-600 bg-blue-50 ring-2 ring-blue-200" : "border-gray-200 bg-white hover:border-blue-300"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-bold text-gray-900">{pkg.name}</h3>
        <span className="font-bold text-red-600">{pkg.price > 0 ? formatPrice(pkg.price) : "Miễn phí"}</span>
      </div>
      {pkg.description && <p className="mt-2 text-sm text-gray-600">{pkg.description}</p>}
      <ul className="mt-3 space-y-1 text-xs text-gray-500">
        {pkg.duration_days && <li>Thời hạn: {pkg.duration_days} ngày</li>}
        {pkg.max_listings && <li>Tối đa {pkg.max_listings} tin</li>}
        {typeof pkg.features?.max_active_listings === "number" && (
          <li>{pkg.features.max_active_listings} tin đăng</li>
        )}
        {typeof pkg.features?.monthly_boost_credits === "number" &&
          pkg.features.monthly_boost_credits > 0 && (
            <li>{pkg.features.monthly_boost_credits} lượt đẩy tin/tháng</li>
          )}
      </ul>
    </button>
  );
}
