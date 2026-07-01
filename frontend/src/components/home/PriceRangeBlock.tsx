"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CarPriceCard from "@/components/home/CarPriceCard";
import { api } from "@/lib/api";
import type { PriceRangeConfig } from "@/lib/priceRanges";
import type { CarListing } from "@/lib/types";

interface Props {
  config: PriceRangeConfig;
}

export default function PriceRangeBlock({ config }: Props) {
  const [cars, setCars] = useState<CarListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .searchCars({
        condition: config.condition,
        price_min: config.priceMin,
        price_max: config.priceMax,
        page: 1,
        limit: 5,
      })
      .then((res) => setCars(res.items))
      .catch(() => setCars([]))
      .finally(() => setLoading(false));
  }, [config]);

  return (
    <div className="price-range-block">
      <h3 className="price-range-block__title">{config.sectionTitle}</h3>

      {loading ? (
        <p className="price-range-block__status">Đang tải tin xe...</p>
      ) : cars.length === 0 ? (
        <p className="price-range-block__status">Chưa có tin bán xe trong khoảng giá này</p>
      ) : (
        <div className="price-range-block__grid" role="list">
          {cars.map((car) => (
            <div key={car.id} role="listitem">
              <CarPriceCard car={car} />
            </div>
          ))}
        </div>
      )}

      <div className="price-range-block__footer">
        <Link href={`/mua-ban-oto/${config.slug}`} className="price-range-block__view-all">
          {config.viewAllLabel} →
        </Link>
      </div>
    </div>
  );
}
