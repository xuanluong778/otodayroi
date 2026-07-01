import { NextResponse } from "next/server";
import { fetchSitemapIndex } from "@/lib/sitemapFetch";
import { buildSitemapIndexXml, XML_RESPONSE_HEADERS } from "@/lib/sitemapXml";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

async function buildIndex() {
  const data = await fetchSitemapIndex();
  const sitemaps = (data?.sitemaps ?? []).map((s) => ({
    loc: absoluteUrl(`/${s.file}`),
    lastmod: s.lastmod || undefined,
  }));
  return buildSitemapIndexXml(sitemaps);
}

export async function GET() {
  const xml = await buildIndex();
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
