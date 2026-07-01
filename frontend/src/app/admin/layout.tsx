import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/site";
import AdminLayoutClient from "./AdminLayoutClient";

export const metadata: Metadata = {
  robots: NOINDEX_ROBOTS,
  title: "Quản trị",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
