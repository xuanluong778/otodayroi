"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { carBrands } from "@/data/carBrands.js";
import type { CarBrand } from "@/data/carBrands.types";
import { getModelsByBrandSlug } from "@/data/carModels";

type CarType = "used" | "new";

export default function HeroSection() {
  const router = useRouter();
  const [carType, setCarType] = useState<CarType>("used");
  const [brandSlug, setBrandSlug] = useState("");
  const [modelSlug, setModelSlug] = useState("");

  const models = useMemo(
    () => (brandSlug ? getModelsByBrandSlug(brandSlug) : []),
    [brandSlug],
  );

  const handleBrandChange = (slug: string) => {
    setBrandSlug(slug);
    setModelSlug("");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("condition", carType);
    if (brandSlug) {
      const brand = carBrands.find((b: CarBrand) => b.slug === brandSlug);
      if (brand) params.set("brand_id", String(brand.id));
    }
    if (modelSlug) {
      const model = models.find((m) => m.slug === modelSlug);
      if (model) params.set("model_id", String(model.id));
    }
    router.push(`/cars?${params}`);
  };

  return (
    <section className="home-hero">
      <div className="home-hero__inner">
        <div className="home-search-box">
          <h2 className="home-search-box__title">Tìm chiếc xe dành cho bạn</h2>

          <div className="home-search-box__tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={carType === "used"}
              className={`home-search-box__tab${carType === "used" ? " is-active" : ""}`}
              onClick={() => setCarType("used")}
            >
              Xe cũ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={carType === "new"}
              className={`home-search-box__tab${carType === "new" ? " is-active" : ""}`}
              onClick={() => setCarType("new")}
            >
              Xe mới
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="home-search-box__field">
              <label htmlFor="brand-select">Chọn hãng xe</label>
              <select
                id="brand-select"
                value={brandSlug}
                onChange={(e) => handleBrandChange(e.target.value)}
              >
                <option value="">-- Chọn hãng xe --</option>
                {carBrands.map((brand: CarBrand) => (
                  <option key={brand.id} value={brand.slug}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="home-search-box__field">
              <label htmlFor="model-select">Chọn dòng xe</label>
              <select
                id="model-select"
                value={modelSlug}
                onChange={(e) => setModelSlug(e.target.value)}
                disabled={!brandSlug}
              >
                <option value="">
                  {brandSlug ? "-- Chọn dòng xe --" : "Vui lòng chọn hãng xe trước"}
                </option>
                {models.map((model) => (
                  <option key={model.id} value={model.slug}>
                    {model.name}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="home-search-box__submit">
              Tìm kiếm
            </button>
          </form>
        </div>

        <div className="home-hero__banner">
          <img
            src="/images/hero-banner@2x.png"
            srcSet="/images/hero-banner.png 1024w, /images/hero-banner@2x.png 2048w"
            sizes="(max-width: 1100px) 100vw, 55vw"
            alt="Ôtô Đây Rồi - Chọn đúng xe, chốt đúng giá"
            className="home-hero__banner-img"
            width={2048}
            height={746}
            fetchPriority="high"
            decoding="sync"
          />
        </div>
      </div>
    </section>
  );
}
