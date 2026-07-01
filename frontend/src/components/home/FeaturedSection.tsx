"use client";

import { useEffect, useState } from "react";
import CarPriceCard from "@/components/home/CarPriceCard";
import { api, ApiError } from "@/lib/api";
import type { CarListing } from "@/lib/types";

export default function FeaturedSection() {
  const [cars, setCars] = useState<CarListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getFeaturedCars()
      .then(setCars)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Tải tin nổi bật thất bại"))
      .finally(() => setLoading(false));
  }, []);

  if (!loading && !error && cars.length === 0) return null;

  return (
    <section className="home-price-ranges" aria-labelledby="featured-title">
      <h2 id="featured-title" className="home-price-ranges__main-title">
        TIN NỔI BẬT
      </h2>

      {loading && <p className="price-range-block__status">Đang tải tin nổi bật...</p>}
      {error && <p className="price-range-block__status price-range-block__status--error">{error}</p>}

      {!loading && !error && cars.length > 0 && (
        <div className="price-range-block__grid">
          {cars.map((car) => (
            <CarPriceCard key={car.id} car={car} />
          ))}
        </div>
      )}
    </section>
  );
}
