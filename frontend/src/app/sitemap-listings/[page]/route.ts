import { NextResponse } from "next/server";
import { fetchListingSitemapUrls } from "@/lib/sitemapFetch";
import { buildUrlSetXml, XML_RESPONSE_HEADERS } from "@/lib/sitemapXml";

export const revalidate = 3600;

type Props = { params: { page: string } };

export async function GET(_request: Request, { params }: Props) {
  const page = Math.max(1, parseInt(params.page, 10) || 1);
  const { entries } = await fetchListingSitemapUrls(page);
  const xml = buildUrlSetXml(entries);
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
