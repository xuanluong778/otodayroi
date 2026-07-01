"use client";

import { useState } from "react";
import Link from "next/link";
import { useFavorites } from "@/context/FavoritesContext";
import { isLoggedIn } from "@/lib/auth";

interface Props {
  listingId: number;
  slug: string;
  title: string;
  price: number;
  imageUrl?: string | null;
  className?: string;
  size?: "sm" | "md";
}

export default function FavoriteButton({
  listingId,
  slug,
  title,
  price,
  imageUrl = null,
  className = "",
  size = "md",
}: Props) {
  const { isFavorited, toggleFavorite, loading } = useFavorites();
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const active = isFavorited(listingId);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy || loading) return;

    setBusy(true);
    setHint(null);
    try {
      const result = await toggleFavorite({ id: listingId, slug, title, price, imageUrl });
      if (result.guestHint && !isLoggedIn()) {
        setHint("Đăng nhập để lưu xe lâu dài");
        window.setTimeout(() => setHint(null), 3500);
      }
    } catch {
      setHint("Không thể lưu. Thử lại sau.");
      window.setTimeout(() => setHint(null), 3000);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`favorite-btn-wrap ${className}`.trim()}>
      <button
        type="button"
        className={`favorite-btn favorite-btn--${size}${active ? " is-active" : ""}${busy ? " is-busy" : ""}`}
        onClick={handleClick}
        aria-label={active ? "Bỏ lưu xe" : "Lưu xe yêu thích"}
        aria-pressed={active}
        disabled={busy || loading}
      >
        <svg width={size === "sm" ? 18 : 22} height={size === "sm" ? 18 : 22} viewBox="0 0 24 24" aria-hidden>
          <path
            d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
            fill={active ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </button>
      {hint && (
        <div className="favorite-btn__hint" role="status">
          {hint}
          {!isLoggedIn() && (
            <Link href="/login" className="favorite-btn__hint-link">
              Đăng nhập
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
