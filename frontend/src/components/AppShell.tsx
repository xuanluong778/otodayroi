"use client";

import HomeHeader from "@/components/home/HomeHeader";
import CompareTray from "@/components/compare/CompareTray";
import { CompareProvider } from "@/context/CompareContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import "@/styles/favorites-compare.css";
import "@/styles/cars-search.css";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <FavoritesProvider>
      <CompareProvider>
        <HomeHeader />
        <main className="site-main">{children}</main>
        <CompareTray />
      </CompareProvider>
    </FavoritesProvider>
  );
}
