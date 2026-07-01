"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CarCard from "@/components/CarCard";
import CarFilters, { FilterBottomSheet } from "@/components/CarFilters";
import CarAdvisorBox from "@/components/advisor/CarAdvisorBox";
import { api } from "@/lib/api";
import {
  DEFAULT_FILTERS,
  SORT_OPTIONS,
  countActiveFilters,
  filtersFromSearchParams,
  filtersToApiParams,
  searchParamsFromFilters,
  type CarSearchFilters,
} from "@/lib/searchFilters";
import type { CarBrand, CarListing } from "@/lib/types";

export default function CarsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlFilters = useMemo(
    () => filtersFromSearchParams(searchParams),
    [searchParams],
  );

  const [draftFilters, setDraftFilters] = useState<CarSearchFilters>(urlFilters);
  const [cars, setCars] = useState<CarListing[]>([]);
  const [brands, setBrands] = useState<CarBrand[]>([]);
  const [models, setModels] = useState<{ id: number; name: string }[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeCount = countActiveFilters(urlFilters);

  useEffect(() => {
    setDraftFilters(urlFilters);
    setPage(Number(searchParams.get("page")) || 1);
  }, [urlFilters, searchParams]);

  useEffect(() => {
    api.getBrands().then(setBrands);
  }, []);

  useEffect(() => {
    if (urlFilters.brand_id) {
      api.getModels(Number(urlFilters.brand_id)).then(setModels);
    } else {
      setModels([]);
    }
  }, [urlFilters.brand_id]);

  const fetchCars = useCallback(async () => {
    setLoading(true);
    try {
      const currentPage = Number(searchParams.get("page")) || 1;
      const res = await api.searchCars(filtersToApiParams(urlFilters, currentPage, 20));
      setCars(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setPage(currentPage);
    } finally {
      setLoading(false);
    }
  }, [urlFilters, searchParams]);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  const pushFilters = (filters: CarSearchFilters, nextPage = 1) => {
    const params = searchParamsFromFilters(filters);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    router.push(qs ? `/cars?${qs}` : "/cars");
  };

  const handleDesktopChange = (filters: CarSearchFilters) => {
    pushFilters(filters, 1);
  };

  const handleBrandChange = (brandId: string) => {
    const next = { ...draftFilters, brand_id: brandId, model_id: "" };
    if (sheetOpen) {
      setDraftFilters(next);
    } else {
      pushFilters(next, 1);
    }
  };

  const handleClear = () => {
    if (sheetOpen) {
      setDraftFilters(DEFAULT_FILTERS);
    } else {
      router.push("/cars");
    }
  };

  const handleSortChange = (sort: string) => {
    pushFilters({ ...urlFilters, sort: sort as CarSearchFilters["sort"] }, 1);
  };

  const applyMobileFilters = () => {
    setSheetOpen(false);
    pushFilters(draftFilters, 1);
  };

  const goToPage = (p: number) => {
    pushFilters(urlFilters, p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="cars-search-page">
      <header className="cars-search-page__header">
        <div>
          <h1 className="cars-search-page__title">Tìm xe ô tô</h1>
          <p className="cars-search-page__subtitle">
            {loading ? "Đang tìm kiếm..." : `${total.toLocaleString("vi-VN")} xe phù hợp`}
          </p>
        </div>
        <div className="cars-search-page__toolbar">
          <button
            type="button"
            className="cars-search-page__filter-btn cars-search-page__filter-btn--mobile"
            onClick={() => {
              setDraftFilters(urlFilters);
              setSheetOpen(true);
            }}
          >
            Lọc xe{activeCount > 0 ? ` (${activeCount})` : ""}
          </button>
          <label className="cars-search-page__sort">
            <span className="sr-only">Sắp xếp</span>
            <select
              value={urlFilters.sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="cars-search-page__sort-select"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <CarAdvisorBox variant="search" defaultCollapsed />

      <div className="cars-search-page__layout">
        <div className="cars-search-page__sidebar">
          <CarFilters
            filters={urlFilters}
            brands={brands}
            models={models}
            onChange={handleDesktopChange}
            onBrandChange={handleBrandChange}
            onClear={handleClear}
          />
        </div>

        <main className="cars-search-page__results">
          {loading ? (
            <div className="cars-search-page__status">
              <div className="cars-search-page__spinner" aria-hidden />
              <p>Đang tải danh sách xe...</p>
            </div>
          ) : cars.length === 0 ? (
            <div className="cars-search-page__status cars-search-page__status--empty">
              <p className="cars-search-page__empty-title">Không tìm thấy xe phù hợp</p>
              <p>Thử đổi bộ lọc hoặc mở rộng khoảng giá, năm sản xuất.</p>
              {activeCount > 0 && (
                <button type="button" className="cars-search-page__clear-btn" onClick={handleClear}>
                  Xóa bộ lọc
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="cars-search-page__grid">
                {cars.map((car) => (
                  <CarCard key={car.id} car={car} />
                ))}
              </div>
              {totalPages > 1 && (
                <nav className="cars-search-page__pagination" aria-label="Phân trang">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => goToPage(page - 1)}
                    className="cars-search-page__page-btn"
                  >
                    Trước
                  </button>
                  <span className="cars-search-page__page-info">
                    Trang {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => goToPage(page + 1)}
                    className="cars-search-page__page-btn"
                  >
                    Sau
                  </button>
                </nav>
              )}
            </>
          )}
        </main>
      </div>

      <FilterBottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onApply={applyMobileFilters}
        activeCount={countActiveFilters(draftFilters)}
        filters={draftFilters}
        brands={brands}
        models={models}
        onChange={setDraftFilters}
        onBrandChange={handleBrandChange}
        onClear={() => setDraftFilters(DEFAULT_FILTERS)}
      />
    </div>
  );
}
