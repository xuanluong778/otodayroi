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
import {
  MAX_COMPARE,
  type CompareEntry,
  carToCompareEntry,
  getCompareEntries,
  saveCompareEntries,
} from "@/lib/compareStorage";

interface CompareContextValue {
  items: CompareEntry[];
  isInCompare: (id: number) => boolean;
  addToCompare: (car: Parameters<typeof carToCompareEntry>[0]) => boolean;
  removeFromCompare: (id: number) => void;
  clearCompare: () => void;
  maxReached: boolean;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CompareEntry[]>([]);

  useEffect(() => {
    setItems(getCompareEntries());
  }, []);

  const persist = useCallback((next: CompareEntry[]) => {
    saveCompareEntries(next);
    setItems(next);
  }, []);

  const isInCompare = useCallback((id: number) => items.some((i) => i.id === id), [items]);

  const addToCompare = useCallback(
    (car: Parameters<typeof carToCompareEntry>[0]) => {
      if (items.some((i) => i.id === car.id)) return true;
      if (items.length >= MAX_COMPARE) return false;
      persist([...items, carToCompareEntry(car)]);
      return true;
    },
    [items, persist],
  );

  const removeFromCompare = useCallback(
    (id: number) => {
      persist(items.filter((i) => i.id !== id));
    },
    [items, persist],
  );

  const clearCompare = useCallback(() => {
    persist([]);
  }, [persist]);

  const value = useMemo(
    () => ({
      items,
      isInCompare,
      addToCompare,
      removeFromCompare,
      clearCompare,
      maxReached: items.length >= MAX_COMPARE,
    }),
    [items, isInCompare, addToCompare, removeFromCompare, clearCompare],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within CompareProvider");
  return ctx;
}
