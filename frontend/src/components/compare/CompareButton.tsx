"use client";

import { useState } from "react";
import { useCompare } from "@/context/CompareContext";
import { MAX_COMPARE } from "@/lib/compareStorage";

interface Props {
  car: {
    id: number;
    slug: string;
    title: string;
    price: number;
    images?: { url: string; is_primary?: boolean }[];
  };
  className?: string;
  variant?: "icon" | "pill";
}

export default function CompareButton({ car, className = "", variant = "pill" }: Props) {
  const { isInCompare, addToCompare, removeFromCompare, maxReached } = useCompare();
  const [message, setMessage] = useState<string | null>(null);
  const selected = isInCompare(car.id);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (selected) {
      removeFromCompare(car.id);
      return;
    }

    if (maxReached) {
      setMessage(`Tối đa ${MAX_COMPARE} xe so sánh`);
      window.setTimeout(() => setMessage(null), 2500);
      return;
    }

    const ok = addToCompare(car);
    if (!ok) {
      setMessage(`Tối đa ${MAX_COMPARE} xe so sánh`);
      window.setTimeout(() => setMessage(null), 2500);
    }
  };

  if (variant === "icon") {
    return (
      <div className={`compare-btn-wrap ${className}`.trim()}>
        <button
          type="button"
          className={`compare-btn compare-btn--icon${selected ? " is-active" : ""}`}
          onClick={handleClick}
          aria-label={selected ? "Bỏ khỏi so sánh" : "Thêm vào so sánh"}
          aria-pressed={selected}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
          </svg>
        </button>
        {message && <span className="compare-btn__msg">{message}</span>}
      </div>
    );
  }

  return (
    <div className={`compare-btn-wrap ${className}`.trim()}>
      <button
        type="button"
        className={`compare-btn${selected ? " is-active" : ""}`}
        onClick={handleClick}
        aria-pressed={selected}
      >
        {selected ? "Đã chọn" : "So sánh"}
      </button>
      {message && <span className="compare-btn__msg">{message}</span>}
    </div>
  );
}
