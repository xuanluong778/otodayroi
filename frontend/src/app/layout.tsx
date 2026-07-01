import type { Metadata } from "next";
import "./globals.css";
import "@/styles/mobile.css";
import "@/styles/home.css";
import "@/styles/salon.css";
import AppShell from "@/components/AppShell";
import SiteJsonLd from "@/components/seo/SiteJsonLd";
import { buildDefaultMetadata } from "@/lib/site";

export const metadata: Metadata = buildDefaultMetadata();

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <SiteJsonLd />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
