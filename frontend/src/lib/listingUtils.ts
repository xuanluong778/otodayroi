import type { CarListing } from "@/lib/types";

export function getListingImage(car: CarListing): string | null {
  const img = car.images.find((i) => i.is_primary) || car.images[0];
  return img?.url ?? null;
}

export function getListingSubtitle(car: CarListing): string {
  const parts: string[] = [String(car.year)];
  if (car.model?.name) parts.push(car.model.name);
  return parts.join(" · ");
}

export function getSellerDisplayName(car: CarListing): string {
  return car.seller?.company_name || car.seller?.full_name || "Người bán";
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price);
}
