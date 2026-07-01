import Link from "next/link";

interface Props {
  verified?: boolean;
  slug?: string | null;
  compact?: boolean;
  className?: string;
}

export default function VerifiedSalonBadge({ verified, slug, compact, className = "" }: Props) {
  if (!verified) return null;

  const badge = (
    <span className={`verified-salon-badge${compact ? " verified-salon-badge--compact" : ""} ${className}`.trim()}>
      <span className="verified-salon-badge__icon" aria-hidden>
        ✓
      </span>
      Salon xác minh
    </span>
  );

  if (slug) {
    return (
      <Link href={`/salons/${slug}`} className="verified-salon-badge__link">
        {badge}
      </Link>
    );
  }

  return badge;
}
