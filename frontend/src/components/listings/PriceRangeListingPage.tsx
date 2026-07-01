"use client";

import { useCallback, useEffect, useState } from "react";
import CarListRow from "@/components/listings/CarListRow";
import { api } from "@/lib/api";
import type { PriceRangeConfig } from "@/lib/priceRanges";
import type { CarListing } from "@/lib/types";

interface Props {
  config: PriceRangeConfig;
}

export default function PriceRangeListingPage({ config }: Props) {
  const [cars, setCars] = useState<CarListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);

  const fetchPage = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const res = await api.searchCars({
          condition: config.condition,
          price_min: config.priceMin,
          price_max: config.priceMax,
          page: p,
          limit: 20,
        });
        setCars(res.items);
        setTotal(res.total);
        setTotalPages(res.total_pages);
        setPage(p);
      } catch {
        setCars([]);
        setTotal(0);
        setTotalPages(0);
      } finally {
        setLoading(false);
      }
    },
    [config],
  );

  useEffect(() => {
    fetchPage(1);
  }, [fetchPage]);

  return (
    <div className="price-list-page">
      <header className="price-list-page__header">
        <h1 className="price-list-page__title">{config.metaTitle}</h1>
        <p className="price-list-page__count">{total > 0 ? `${total} tin đăng` : ""}</p>
      </header>

      {loading ? (
        <p className="price-list-page__status">Đang tải tin xe...</p>
      ) : cars.length === 0 ? (
        <p className="price-list-page__status">Chưa có tin bán xe trong khoảng giá này</p>
      ) : (
        <>
          <div className="price-list-page__list">
            {cars.map((car) => (
              <CarListRow key={car.id} car={car} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="price-list-page__pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => fetchPage(page - 1)}
                className="price-list-page__page-btn"
              >
                Trước
              </button>
              <span className="price-list-page__page-info">
                Trang {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => fetchPage(page + 1)}
                className="price-list-page__page-btn"
              >
                Sau
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
