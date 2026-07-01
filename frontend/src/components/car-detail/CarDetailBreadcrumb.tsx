import Link from "next/link";
import type { CarListing } from "@/lib/types";
import {
  PROVINCE_SEO_SLUGS,
  seoBrandModelPath,
  seoBrandPath,
  seoProvincePath,
} from "@/lib/seoLanding";

interface Props {
  car: CarListing;
}

export default function CarDetailBreadcrumb({ car }: Props) {
  const brand = car.brand;
  const model = car.model;
  const provinceSlug = car.province ? PROVINCE_SEO_SLUGS[car.province] : null;

  return (
    <nav className="car-breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li><Link href="/">Trang chủ</Link></li>
        <li><Link href="/cars">Mua bán ô tô</Link></li>
        {brand && (
          <li>
            <Link href={seoBrandPath(brand.slug)}>{brand.name}</Link>
          </li>
        )}
        {brand && model && (
          <li>
            <Link href={seoBrandModelPath(brand.slug, model.slug)}>{model.name}</Link>
          </li>
        )}
        {provinceSlug && (
          <li>
            <Link href={seoProvincePath(provinceSlug)}>{car.province}</Link>
          </li>
        )}
        <li aria-current="page">{car.title}</li>
      </ol>
    </nav>
  );
}
