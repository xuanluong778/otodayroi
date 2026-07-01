import type { Metadata } from "next";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/site";

export const metadata: Metadata = {
  robots: NOINDEX_FOLLOW_ROBOTS,
  title: "Yêu thích",
};

export default function FavoritesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
