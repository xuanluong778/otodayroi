const COMPARE_KEY = "otodayroi_compare";
export const MAX_COMPARE = 4;

export interface CompareEntry {
  id: number;
  slug: string;
  title: string;
  price: number;
  imageUrl: string | null;
}

export function getCompareEntries(): CompareEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(COMPARE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CompareEntry[];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

export function saveCompareEntries(entries: CompareEntry[]): void {
  localStorage.setItem(COMPARE_KEY, JSON.stringify(entries.slice(0, MAX_COMPARE)));
}

export function carToCompareEntry(car: {
  id: number;
  slug: string;
  title: string;
  price: number;
  images?: { url: string; is_primary?: boolean }[];
}): CompareEntry {
  const img = car.images?.find((i) => i.is_primary) || car.images?.[0];
  return {
    id: car.id,
    slug: car.slug,
    title: car.title,
    price: car.price,
    imageUrl: img?.url ?? null,
  };
}
