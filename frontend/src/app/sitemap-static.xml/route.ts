import { NextResponse } from "next/server";
import { fetchStaticSitemapUrls } from "@/lib/sitemapFetch";
import { buildUrlSetXml, XML_RESPONSE_HEADERS } from "@/lib/sitemapXml";

export const revalidate = 3600;

export async function GET() {
  const entries = await fetchStaticSitemapUrls();
  const xml = buildUrlSetXml(entries);
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
