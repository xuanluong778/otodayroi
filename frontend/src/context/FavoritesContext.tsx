"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import {
  addLocalFavorite,
  getLocalFavoriteIds,
  isLocalFavorite,
  removeLocalFavorite,
} from "@/lib/favoritesLocal";

interface FavoriteSnapshot {
  id: number;
  slug: string;
  title: string;
  price: number;
  imageUrl: string | null;
}

interface FavoritesContextValue {
  favoriteIds: Set<number>;
  loading: boolean;
  isFavorited: (id: number) => boolean;
  toggleFavorite: (snapshot: FavoriteSnapshot) => Promise<{ isFavorited: boolean; guestHint?: boolean }>;
  refresh: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isLoggedIn()) {
      setFavoriteIds(new Set(getLocalFavoriteIds()));
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getFavorites();
      setFavoriteIds(new Set(res.items.map((i) => i.id)));
    } catch {
      setFavoriteIds(new Set(getLocalFavoriteIds()));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const isFavorited = useCallback(
    (id: number) => favoriteIds.has(id),
    [favoriteIds],
  );

  const toggleFavorite = useCallback(
    async (snapshot: FavoriteSnapshot) => {
      const currently = favoriteIds.has(snapshot.id);

      if (!isLoggedIn()) {
        if (currently) {
          removeLocalFavorite(snapshot.id);
          setFavoriteIds((prev) => {
            const next = new Set(prev);
            next.delete(snapshot.id);
            return next;
          });
          return { isFavorited: false, guestHint: true };
        }
        addLocalFavorite(snapshot);
        setFavoriteIds((prev) => new Set(prev).add(snapshot.id));
        return { isFavorited: true, guestHint: true };
      }

      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (currently) next.delete(snapshot.id);
        else next.add(snapshot.id);
        return next;
      });

      try {
        if (currently) {
          await api.removeFavorite(snapshot.id);
          return { isFavorited: false };
        }
        await api.addFavorite(snapshot.id);
        return { isFavorited: true };
      } catch {
        await refresh();
        throw new Error("Không thể cập nhật yêu thích");
      }
    },
    [favoriteIds, refresh],
  );

  const value = useMemo(
    () => ({ favoriteIds, loading, isFavorited, toggleFavorite, refresh }),
    [favoriteIds, loading, isFavorited, toggleFavorite, refresh],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}

export function useIsFavorited(listingId: number): boolean {
  const { isFavorited, favoriteIds } = useFavorites();
  return isFavorited(listingId);
}

/** For SSR-safe check before provider hydrates */
export function isFavoritedFallback(listingId: number): boolean {
  if (isLoggedIn()) return false;
  return isLocalFavorite(listingId);
}
