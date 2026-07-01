"use client";

import Link from "next/link";
import { FormEvent, useCallback, useState } from "react";
import CarListRow from "@/components/listings/CarListRow";
import { api } from "@/lib/api";
import type { SeoLandingData } from "@/lib/seoLanding";
import type { CarListing } from "@/lib/types";

interface Props {
  initial: SeoLandingData;
}

export default function SeoLandingView({ initial }: Props) {
  const [cars, setCars] = useState<CarListing[]>(initial.listings);
  const [total, setTotal] = useState(initial.total);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(Math.ceil(initial.total / 24) || 1);
  const [loading, setLoading] = useState(false);
  const [priceMin, setPriceMin] = useState(
    initial.filters.price_min != null ? String(initial.filters.price_min) : "",
  );
  const [priceMax, setPriceMax] = useState(
    initial.filters.price_max != null ? String(initial.filters.price_max) : "",
  );

  const baseParams = useCallback(() => {
    const p: Record<string, string | number> = { limit: 24 };
    const f = initial.filters;
    if (f.brand_id) p.brand_id = Number(f.brand_id);
    if (f.model_id) p.model_id = Number(f.model_id);
    if (f.province) p.province = String(f.province);
    if (f.body_type) p.body_type = String(f.body_type);
    if (f.fuel_type) p.fuel_type = String(f.fuel_type);
    if (f.seats_min) p.seats_min = Number(f.seats_min);
    if (f.condition) p.condition = String(f.condition);
    if (priceMin) p.price_min = Number(priceMin);
    else if (f.price_min) p.price_min = Number(f.price_min);
    if (priceMax) p.price_max = Number(priceMax);
    else if (f.price_max) p.price_max = Number(f.price_max);
    return p;
  }, [initial.filters, priceMin, priceMax]);

  const fetchPage = async (p: number) => {
    setLoading(true);
    try {
      const res = await api.searchCars({ ...baseParams(), page: p });
      setCars(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setPage(p);
    } catch {
      setCars([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (e: FormEvent) => {
    e.preventDefault();
    fetchPage(1);
  };

  return (
    <div className="seo-landing">
      <nav className="seo-landing__breadcrumb" aria-label="Breadcrumb">
        <ol>
          {initial.breadcrumb.map((item, i) => (
            <li key={item.path}>
              {i < initial.breadcrumb.length - 1 ? (
                <Link href={item.path}>{item.name}</Link>
              ) : (
                <span aria-current="page">{item.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <header className="seo-landing__header">
        <h1>{initial.h1}</h1>
        <p className="seo-landing__intro">{initial.intro_text}</p>
      </header>

      <form className="seo-landing__filters" onSubmit={handleFilter}>
        <span className="seo-landing__filters-label">Lọc thêm (không đổi URL):</span>
        <input
          type="number"
          placeholder="Giá từ (đ)"
          value={priceMin}
          onChange={(e) => setPriceMin(e.target.value)}
        />
        <input
          type="number"
          placeholder="Giá đến (đ)"
          value={priceMax}
          onChange={(e) => setPriceMax(e.target.value)}
        />
        <button type="submit" className="seo-landing__filter-btn">
          Áp dụng
        </button>
        <Link href="/cars" className="seo-landing__search-link">
          Tìm kiếm nâng cao →
        </Link>
      </form>

      {loading ? (
        <p className="price-list-page__status">Đang tải tin xe...</p>
      ) : cars.length === 0 ? (
        <p className="price-list-page__status">Không có tin phù hợp bộ lọc.</p>
      ) : (
        <>
          <p className="seo-landing__count">{total.toLocaleString("vi-VN")} tin đăng</p>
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

      {initial.related_links.length > 0 && (
        <section className="seo-landing__related">
          <h2>Trang liên quan</h2>
          <ul>
            {initial.related_links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {initial.faq.length > 0 && (
        <section className="seo-landing__faq">
          <h2>Câu hỏi thường gặp</h2>
          <dl>
            {initial.faq.map((item) => (
              <div key={item.question}>
                <dt>{item.question}</dt>
                <dd>{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
