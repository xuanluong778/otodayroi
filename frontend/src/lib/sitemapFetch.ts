import { API_BASE } from "@/lib/types";
import type { SitemapUrlEntry } from "@/lib/sitemapXml";
import { absoluteUrl } from "@/lib/site";

interface ApiUrl {
  path: string;
  lastmod?: string | null;
  changefreq?: string | null;
  priority?: string | null;
}

interface SitemapUrlsResponse {
  urls: ApiUrl[];
  total_pages?: number | null;
}

interface SitemapIndexResponse {
  sitemaps: { file: string; lastmod?: string | null }[];
}

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export function toSitemapEntries(urls: ApiUrl[]): SitemapUrlEntry[] {
  return urls.map((u) => ({
    loc: absoluteUrl(u.path),
    lastmod: u.lastmod || undefined,
    changefreq: (u.changefreq as SitemapUrlEntry["changefreq"]) || undefined,
    priority: u.priority || undefined,
  }));
}

export async function fetchSitemapIndex() {
  return fetchJson<SitemapIndexResponse>("/seo/sitemap/index");
}

export async function fetchStaticSitemapUrls() {
  const data = await fetchJson<SitemapUrlsResponse>("/seo/sitemap/static");
  return data ? toSitemapEntries(data.urls) : [];
}

export async function fetchListingSitemapUrls(page = 1) {
  const data = await fetchJson<SitemapUrlsResponse>(`/seo/sitemap/listings?page=${page}`);
  return data ? { entries: toSitemapEntries(data.urls), totalPages: data.total_pages ?? 1 } : { entries: [], totalPages: 1 };
}

export async function fetchSeoPagesSitemapUrls() {
  const data = await fetchJson<SitemapUrlsResponse>("/seo/sitemap/seo-pages");
  return data ? toSitemapEntries(data.urls) : [];
}

export async function fetchSalonSitemapUrls() {
  const data = await fetchJson<SitemapUrlsResponse>("/seo/sitemap/salons");
  return data ? toSitemapEntries(data.urls) : [];
}
