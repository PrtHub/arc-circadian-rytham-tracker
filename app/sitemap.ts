import type { MetadataRoute } from "next";
import { getAllSitemapEntries } from "@/lib/sitemap-data";

// The site's one sitemap, served by Next.js at /sitemap.xml and listed in robots.txt.
// Which URLs go in, and their dates, is decided in lib/sitemap-data.ts.
export default function sitemap(): MetadataRoute.Sitemap {
  return getAllSitemapEntries();
}
