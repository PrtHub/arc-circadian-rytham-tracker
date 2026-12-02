import { getGuidesSitemapEntries, renderUrlSetXml, xmlResponse } from "@/lib/sitemap-data";

export const dynamic = "force-static";

export function GET() {
  return xmlResponse(renderUrlSetXml(getGuidesSitemapEntries()));
}
