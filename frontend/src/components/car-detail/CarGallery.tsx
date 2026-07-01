"use client";

import { useCallback, useState, type TouchEvent } from "react";
import type { CarImage } from "@/lib/types";
import ListingImage from "@/components/ui/ListingImage";

interface Props {
  images: CarImage[];
  title: string;
}

export default function CarGallery({ images, title }: Props) {
  const sorted = [...images].sort((a, b) => {
    if (a.is_primary) return -1;
    if (b.is_primary) return 1;
    return a.sort_order - b.sort_order;
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const active = sorted[activeIndex];

  const goNext = useCallback(() => {
    setActiveIndex((i) => (i + 1) % sorted.length);
  }, [sorted.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((i) => (i - 1 + sorted.length) % sorted.length);
  }, [sorted.length]);

  const onTouchStart = useCallback((e: TouchEvent<HTMLDivElement>) => {
    e.currentTarget.dataset.touchX = String(e.touches[0].clientX);
  }, []);

  const onTouchEnd = useCallback(
    (e: TouchEvent<HTMLDivElement>) => {
      const startX = Number(e.currentTarget.dataset.touchX);
      const endX = e.changedTouches[0].clientX;
      const delta = endX - startX;
      if (Math.abs(delta) < 40) return;
      if (delta < 0) goNext();
      else goPrev();
    },
    [goNext, goPrev],
  );

  if (sorted.length === 0) {
    return (
      <div className="car-gallery">
        <div className="car-gallery__main car-gallery__main--empty">Chưa có ảnh</div>
      </div>
    );
  }

  return (
    <div className="car-gallery">
      <div
        className="car-gallery__main"
        onTouchStart={sorted.length > 1 ? onTouchStart : undefined}
        onTouchEnd={sorted.length > 1 ? onTouchEnd : undefined}
      >
        <ListingImage
          src={active.url}
          alt={title}
          fill
          className="car-gallery__image"
          priority
          sizes="100vw"
        />
        {sorted.length > 1 && (
          <>
            <span className="car-gallery__counter">
              {activeIndex + 1} / {sorted.length}
            </span>
            <button
              type="button"
              className="car-gallery__nav car-gallery__nav--prev"
              onClick={goPrev}
              aria-label="Ảnh trước"
            >
              ‹
            </button>
            <button
              type="button"
              className="car-gallery__nav car-gallery__nav--next"
              onClick={goNext}
              aria-label="Ảnh sau"
            >
              ›
            </button>
          </>
        )}
      </div>
      {sorted.length > 1 && (
        <div className="car-gallery__thumbs" role="list">
          {sorted.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              role="listitem"
              className={`car-gallery__thumb${idx === activeIndex ? " is-active" : ""}`}
              onClick={() => setActiveIndex(idx)}
              aria-label={`Ảnh ${idx + 1}`}
            >
              <ListingImage src={img.url} alt="" width={96} height={72} className="car-gallery__thumb-img" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
