"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import CarCard from "@/components/CarCard";
import { api } from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { getLocalFavoriteIds } from "@/lib/favoritesLocal";
import type { CarListing, CompareListingItem } from "@/lib/types";
import { formatPrice } from "@/lib/listingUtils";

function CompareMiniCard({ item }: { item: CompareListingItem }) {
  return (
    <article className="fav-mini-card">
      <Link href={`/cars/${item.slug}`} className="fav-mini-card__media">
        {item.primary_image ? (
          <img src={item.primary_image} alt={item.title} />
        ) : (
          <div className="fav-mini-card__placeholder">Chưa có ảnh</div>
        )}
      </Link>
      <div className="fav-mini-card__body">
        <Link href={`/cars/${item.slug}`} className="fav-mini-card__title">
          {item.title}
        </Link>
        <p className="fav-mini-card__price">{formatPrice(item.price)}</p>
      </div>
    </article>
  );
}

export default function FavoritesPageClient() {
  const [cars, setCars] = useState<CarListing[]>([]);
  const [guestItems, setGuestItems] = useState<CompareListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const auth = isLoggedIn();
    setLoggedIn(auth);

    try {
      if (auth) {
        const res = await api.getFavorites();
        setCars(res.items);
        setGuestItems([]);
      } else {
        const ids = getLocalFavoriteIds();
        if (ids.length === 0) {
          setGuestItems([]);
          setCars([]);
        } else {
          const res = await api.compareCars(ids);
          setGuestItems(res.items);
          setCars([]);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const total = loggedIn ? cars.length : guestItems.length;

  return (
    <div className="favorites-page">
      <header className="favorites-page__header">
        <h1>Xe đã lưu</h1>
        <p>{loading ? "Đang tải..." : `${total} xe trong danh sách`}</p>
        {!loggedIn && total > 0 && (
          <p className="favorites-page__guest-hint">
            Bạn đang lưu tạm trên thiết bị.{" "}
            <Link href="/login">Đăng nhập</Link> để lưu xe lâu dài trên tài khoản.
          </p>
        )}
      </header>

      {loading ? (
        <div className="favorites-page__status">Đang tải danh sách...</div>
      ) : total === 0 ? (
        <div className="favorites-page__status favorites-page__status--empty">
          <p>Chưa có xe yêu thích.</p>
          <Link href="/cars" className="car-cta car-cta--interest">
            Khám phá xe đang bán
          </Link>
        </div>
      ) : loggedIn ? (
        <div className="favorites-page__grid">
          {cars.map((car) => (
            <CarCard key={car.id} car={car} />
          ))}
        </div>
      ) : (
        <div className="favorites-page__grid favorites-page__grid--mini">
          {guestItems.map((item) => (
            <CompareMiniCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
