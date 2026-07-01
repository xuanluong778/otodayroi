export interface CarModel {
  id: number;
  brandSlug: string;
  name: string;
  slug: string;
}

/** Mock models — sẽ thay bằng API car_models sau này */
export const carModels: CarModel[] = [
  { id: 1, brandSlug: "toyota", name: "Vios", slug: "vios" },
  { id: 2, brandSlug: "toyota", name: "Camry", slug: "camry" },
  { id: 3, brandSlug: "toyota", name: "Fortuner", slug: "fortuner" },
  { id: 4, brandSlug: "toyota", name: "Corolla Cross", slug: "corolla-cross" },
  { id: 5, brandSlug: "honda", name: "City", slug: "city" },
  { id: 6, brandSlug: "honda", name: "Civic", slug: "civic" },
  { id: 7, brandSlug: "honda", name: "CR-V", slug: "cr-v" },
  { id: 8, brandSlug: "hyundai", name: "Accent", slug: "accent" },
  { id: 9, brandSlug: "hyundai", name: "Tucson", slug: "tucson" },
  { id: 10, brandSlug: "vinfast", name: "VF5", slug: "vf5" },
  { id: 11, brandSlug: "vinfast", name: "VF6", slug: "vf6" },
  { id: 12, brandSlug: "vinfast", name: "VF8", slug: "vf8" },
  { id: 13, brandSlug: "mazda", name: "CX-5", slug: "cx-5" },
  { id: 14, brandSlug: "mazda", name: "Mazda3", slug: "mazda3" },
  { id: 15, brandSlug: "kia", name: "Seltos", slug: "seltos" },
  { id: 16, brandSlug: "kia", name: "Sportage", slug: "sportage" },
];

export function getModelsByBrandSlug(brandSlug: string): CarModel[] {
  return carModels.filter((m) => m.brandSlug === brandSlug);
}
