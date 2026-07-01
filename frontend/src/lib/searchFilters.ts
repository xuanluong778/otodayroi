export type ListingSort =
  | "promotion"
  | "newest"
  | "price_asc"
  | "price_desc"
  | "year_desc"
  | "mileage_asc";

export type BodyType =
  | "sedan"
  | "suv"
  | "hatchback"
  | "pickup"
  | "mpv"
  | "coupe"
  | "van"
  | "truck";

export type SellerType = "individual" | "salon";

export interface CarSearchFilters {
  q: string;
  brand_id: string;
  model_id: string;
  year_min: string;
  year_max: string;
  price_range: string;
  price_min: string;
  price_max: string;
  mileage_min: string;
  mileage_max: string;
  province: string;
  body_type: string;
  transmission: string;
  fuel_type: string;
  condition: string;
  seller_type: string;
  featured_only: string;
  verified_only: string;
  sort: ListingSort;
}

export const DEFAULT_FILTERS: CarSearchFilters = {
  q: "",
  brand_id: "",
  model_id: "",
  year_min: "",
  year_max: "",
  price_range: "",
  price_min: "",
  price_max: "",
  mileage_min: "",
  mileage_max: "",
  province: "",
  body_type: "",
  transmission: "",
  fuel_type: "",
  condition: "",
  seller_type: "",
  featured_only: "",
  verified_only: "",
  sort: "promotion",
};

export const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "promotion", label: "Tin nổi bật trước" },
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá thấp đến cao" },
  { value: "price_desc", label: "Giá cao đến thấp" },
  { value: "year_desc", label: "Năm mới nhất" },
  { value: "mileage_asc", label: "Số km thấp nhất" },
];

export const PRICE_PRESETS = [
  { id: "duoi-300-trieu", label: "Dưới 300 triệu", min: undefined, max: 299_999_999 },
  { id: "300-500-trieu", label: "300 – 500 triệu", min: 300_000_000, max: 500_000_000 },
  { id: "500-700-trieu", label: "500 – 700 triệu", min: 500_000_000, max: 700_000_000 },
  { id: "700-trieu-1-ty", label: "700 triệu – 1 tỷ", min: 700_000_000, max: 1_000_000_000 },
  { id: "tren-1-ty", label: "Trên 1 tỷ", min: 1_000_000_001, max: undefined },
] as const;

const FILTER_KEYS = Object.keys(DEFAULT_FILTERS) as (keyof CarSearchFilters)[];

export function filtersFromSearchParams(sp: URLSearchParams): CarSearchFilters {
  const filters = { ...DEFAULT_FILTERS };
  for (const key of FILTER_KEYS) {
    const value = sp.get(key);
    if (value) {
      (filters as Record<string, string>)[key] = value;
    }
  }
  if (!filters.sort) filters.sort = "promotion";
  return filters;
}

export function searchParamsFromFilters(filters: CarSearchFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value && value !== DEFAULT_FILTERS[key]) {
      params.set(key, String(value));
    }
  }
  return params;
}

function resolvePriceRange(filters: CarSearchFilters): { price_min?: number; price_max?: number } {
  if (filters.price_range) {
    const preset = PRICE_PRESETS.find((p) => p.id === filters.price_range);
    if (preset) {
      return { price_min: preset.min, price_max: preset.max };
    }
  }
  const price_min = filters.price_min ? Number(filters.price_min) : undefined;
  const price_max = filters.price_max ? Number(filters.price_max) : undefined;
  return {
    price_min: price_min && !Number.isNaN(price_min) ? price_min : undefined,
    price_max: price_max && !Number.isNaN(price_max) ? price_max : undefined,
  };
}

export function filtersToApiParams(
  filters: CarSearchFilters,
  page: number,
  limit: number,
): Record<string, string | number | boolean | undefined> {
  const { price_min, price_max } = resolvePriceRange(filters);
  const num = (v: string) => {
    if (!v) return undefined;
    const n = Number(v);
    return Number.isNaN(n) ? undefined : n;
  };

  return {
    q: filters.q || undefined,
    brand_id: num(filters.brand_id),
    model_id: num(filters.model_id),
    year_min: num(filters.year_min),
    year_max: num(filters.year_max),
    price_min,
    price_max,
    mileage_min: num(filters.mileage_min),
    mileage_max: num(filters.mileage_max),
    province: filters.province || undefined,
    body_type: filters.body_type || undefined,
    transmission: filters.transmission || undefined,
    fuel_type: filters.fuel_type || undefined,
    condition: filters.condition || undefined,
    seller_type: filters.seller_type || undefined,
    featured_only: filters.featured_only === "1" ? true : undefined,
    verified_only: filters.verified_only === "1" ? true : undefined,
    sort: filters.sort || "promotion",
    page,
    limit,
  };
}

export function countActiveFilters(filters: CarSearchFilters): number {
  let count = 0;
  for (const key of FILTER_KEYS) {
    if (key === "sort") continue;
    const value = filters[key];
    if (value && value !== DEFAULT_FILTERS[key]) count += 1;
  }
  return count;
}

export function hasActiveFilters(filters: CarSearchFilters): boolean {
  return countActiveFilters(filters) > 0;
}
