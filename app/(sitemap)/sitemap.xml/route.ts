import { sitemapResponse } from "@/lib/sitemap-data";

export const revalidate = 3600;

export function GET() {
  return sitemapResponse();
}
