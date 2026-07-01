import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/site";

export const metadata: Metadata = {
  robots: NOINDEX_ROBOTS,
  title: "Đăng ký",
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
