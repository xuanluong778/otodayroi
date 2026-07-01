import Link from "next/link";

interface Props {
  message: string;
  code?: string;
  className?: string;
}

export default function QuotaExceededAlert({ message, code, className = "" }: Props) {
  const isListingQuota = code === "listing_quota_exceeded" || code === "image_quota_exceeded";

  return (
    <div className={`rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 ${className}`}>
      <p className="font-semibold">{isListingQuota ? "Đã đạt giới hạn gói" : "Cần nâng cấp gói"}</p>
      <p className="mt-1">{message}</p>
      <Link
        href="/dashboard/pricing"
        className="mt-3 inline-block rounded bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
      >
        Xem gói & nâng cấp
      </Link>
    </div>
  );
}
