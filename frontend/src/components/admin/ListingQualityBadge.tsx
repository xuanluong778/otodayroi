interface Props {
  score: number;
  compact?: boolean;
}

function tone(score: number): "good" | "mid" | "low" {
  if (score >= 70) return "good";
  if (score >= 45) return "mid";
  return "low";
}

export default function ListingQualityBadge({ score, compact }: Props) {
  const t = tone(score);
  return (
    <span className={`admin-quality-badge admin-quality-badge--${t}${compact ? " is-compact" : ""}`}>
      {score}
      {!compact && <span className="admin-quality-badge__suffix">/100</span>}
    </span>
  );
}
