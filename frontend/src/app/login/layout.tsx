import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/site";

export const metadata: Metadata = {
  robots: NOINDEX_ROBOTS,
  title: "Đăng nhập",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
