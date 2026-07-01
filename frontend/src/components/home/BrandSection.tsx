import Link from "next/link";
import { carBrands } from "@/data/carBrands.js";
import type { CarBrand } from "@/data/carBrands.types";

function brandInitials(name: string): string {
  const words = name.split(/[\s&]+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 3).toUpperCase();
}

export default function BrandSection() {
  return (
    <section className="home-brands" aria-labelledby="brands-title">
      <div className="home-brands__header">
        <h2 id="brands-title" className="home-brands__title">
          Tin bán xe cũ theo hãng
        </h2>
        <Link href="/cars" className="home-brands__link">
          Xem tất cả →
        </Link>
      </div>

      <div className="home-brands__track" role="list">
        {carBrands.map((brand: CarBrand) => (
          <Link
            key={brand.id}
            href={`/cars?brand_id=${brand.id}&condition=used`}
            className="home-brand-card"
            role="listitem"
            title={`Xe ${brand.name} cũ`}
          >
            <div className="home-brand-card__logo">{brandInitials(brand.name)}</div>
            <span className="home-brand-card__name">{brand.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
