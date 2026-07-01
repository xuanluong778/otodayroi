"use client";

import { FormEvent, useCallback, useState } from "react";
import CarCard from "@/components/CarCard";
import VerifiedSalonBadge from "@/components/salon/VerifiedSalonBadge";
import { api } from "@/lib/api";
import type { CarListing, SalonPublic } from "@/lib/types";

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "").replace(/^0/, "84");
}

interface Props {
  salon: SalonPublic;
  initialListings: CarListing[];
}

export default function SalonPublicView({ salon, initialListings }: Props) {
  const [listings, setListings] = useState(initialListings);
  const [q, setQ] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");

  const loadListings = useCallback(
    (searchQ?: string) => {
      const params: Record<string, string | number> = { limit: 24 };
      const query = searchQ ?? q;
      if (query.trim()) params.q = query.trim();
      if (priceMin) params.price_min = Number(priceMin);
      if (priceMax) params.price_max = Number(priceMax);
      return api.getSalonListings(salon.slug, params).then((res) => setListings(res.items));
    },
    [salon.slug, q, priceMin, priceMax],
  );

  const handleFilter = (e: FormEvent) => {
    e.preventDefault();
    loadListings();
  };

  const address = [salon.address, salon.district, salon.province].filter(Boolean).join(", ");

  return (
    <div className="salon-page">
      <section className="salon-hero">
        {salon.cover_url && <img src={salon.cover_url} alt="" className="salon-hero__cover" />}
        <div className="salon-hero__overlay" />
        <div className="salon-hero__body">
          {salon.logo_url ? (
            <img src={salon.logo_url} alt="" className="salon-hero__logo" />
          ) : (
            <div className="salon-hero__logo salon-hero__logo--placeholder">{salon.name.charAt(0)}</div>
          )}
          <div className="salon-hero__info">
            <h1>{salon.name}</h1>
            <VerifiedSalonBadge verified={salon.is_verified} />
            <p className="salon-hero__meta">
              {address || salon.province || "—"} · {salon.listing_count} xe đang bán
            </p>
            <div className="salon-hero__contacts">
              {salon.phone && (
                <a href={`tel:${salon.phone}`} className="salon-contact-btn salon-contact-btn--primary">
                  Gọi {salon.phone}
                </a>
              )}
              {salon.zalo_phone && (
                <a
                  href={`https://zalo.me/${normalizePhone(salon.zalo_phone)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="salon-contact-btn"
                >
                  Zalo
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {salon.description && (
        <section className="salon-about">
          <h2>Giới thiệu salon</h2>
          <p>{salon.description}</p>
        </section>
      )}

      <section>
        <div className="salon-listings__head">
          <h2>Xe đang bán</h2>
          <form className="salon-filters" onSubmit={handleFilter}>
            <input
              type="search"
              placeholder="Tìm trong salon"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <input
              type="number"
              placeholder="Giá từ"
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
            />
            <input
              type="number"
              placeholder="Giá đến"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
            />
            <button
              type="submit"
              className="salon-contact-btn salon-contact-btn--primary"
              style={{ color: "#0f4c81" }}
            >
              Lọc
            </button>
          </form>
        </div>

        {listings.length === 0 ? (
          <div className="salon-empty">Salon chưa có xe đang bán.</div>
        ) : (
          <div className="salon-grid">
            {listings.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
