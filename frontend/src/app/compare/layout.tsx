import type { Metadata } from "next";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/site";

export const metadata: Metadata = {
  robots: NOINDEX_FOLLOW_ROBOTS,
  title: "So sánh xe",
};

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
