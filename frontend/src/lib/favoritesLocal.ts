const LOCAL_FAVORITES_KEY = "otodayroi_favorites_local";

export interface LocalFavoriteSnapshot {
  id: number;
  slug: string;
  title: string;
  price: number;
  imageUrl: string | null;
  savedAt: string;
}

export function getLocalFavorites(): LocalFavoriteSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalFavoriteSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getLocalFavoriteIds(): number[] {
  return getLocalFavorites().map((f) => f.id);
}

export function isLocalFavorite(listingId: number): boolean {
  return getLocalFavoriteIds().includes(listingId);
}

export function addLocalFavorite(snapshot: Omit<LocalFavoriteSnapshot, "savedAt">): void {
  const list = getLocalFavorites().filter((f) => f.id !== snapshot.id);
  list.unshift({ ...snapshot, savedAt: new Date().toISOString() });
  localStorage.setItem(LOCAL_FAVORITES_KEY, JSON.stringify(list));
}

export function removeLocalFavorite(listingId: number): void {
  const list = getLocalFavorites().filter((f) => f.id !== listingId);
  localStorage.setItem(LOCAL_FAVORITES_KEY, JSON.stringify(list));
}

export function clearLocalFavorites(): void {
  localStorage.removeItem(LOCAL_FAVORITES_KEY);
}
