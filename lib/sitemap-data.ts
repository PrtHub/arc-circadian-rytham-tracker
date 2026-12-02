import { blogPosts } from "@/lib/blog-data";
import { chronotypeDetails } from "@/lib/chronotype-data";
import { audienceDetails } from "@/lib/audience-data";
import { scienceArticles } from "@/lib/science-data";
import { booksData } from "@/lib/book-data";
import { guidesData } from "@/lib/guides-data";
import { CAFFEINE_DRINKS, INDEXED_DRINK_SLUGS } from "@/lib/caffeine-drinks";
import { COMPATIBILITY_PAIRINGS } from "@/lib/chronotype-compatibility-data";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://arccircadian.com";

// Stable release date so Googlebot doesn't treat every crawl as a full-site rewrite.
export const SITE_UPDATED = new Date("2026-12-02T00:00:00.000Z");

export interface SitemapEntry {
  url: string;
  lastModified: Date;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
}

export const CHILD_SITEMAPS = [
  "sitemap-core.xml",
  "sitemap-tools.xml",
  "sitemap-blogs.xml",
  "sitemap-guides.xml",
] as const;

const REDIRECTED_BLOG_SLUGS = new Set([
  "oura-ring-vs-arc-circadian-rhythm-tracker",
]);

const REDIRECTED_GUIDE_SLUGS = new Set([
  "caffeine-half-life-optimization-guide",
  "morning-sunlight-lux-protocol-guide",
]);

export function getCoreSitemapEntries(): SitemapEntry[] {
  const now = SITE_UPDATED;

  const primaryHubs: SitemapEntry[] = [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/site-map`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tools`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/guides`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/science`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/books`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/support`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/schedules`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
  ];

  const chronotypes: SitemapEntry[] = [
    ...Object.keys(chronotypeDetails).map((slug) => ({
      url: `${SITE_URL}/chronotype/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    { url: `${SITE_URL}/chronotype/wolf-working-9-to-5`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/chronotype/bear-working-9-to-5`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/chronotype/lion-working-9-to-5`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/chronotype/dolphin-working-9-to-5`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
  ];

  const audiences: SitemapEntry[] = Object.keys(audienceDetails).map((slug) => ({
    url: `${SITE_URL}/for/${slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...primaryHubs, ...chronotypes, ...audiences];
}

export function getToolsSitemapEntries(): SitemapEntry[] {
  const now = SITE_UPDATED;

  const coreTools: SitemapEntry[] = [
    { url: `${SITE_URL}/tools/caffeine-calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tools/chronotype-quiz`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tools/fatigue-diagnostic`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tools/circadian-reset-planner`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tools/melatonin-timing-calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/sleep-cycle-calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tools/daily-schedule-generator`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tools/nap-calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/jetlag-planner`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/sunlight-calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/chronotype-compatibility`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/social-jetlag-calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/sleep-debt-calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/chronotype-visualizer`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/sleep-cocktail`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/tools/daylight-saving-time-planner`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
  ];

  const caffeineDrinks: SitemapEntry[] = CAFFEINE_DRINKS.filter((drink) =>
    INDEXED_DRINK_SLUGS.has(drink.slug)
  ).map((drink) => ({
    url: `${SITE_URL}/tools/caffeine-calculator/${drink.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const compatibilityPairings: SitemapEntry[] = Object.values(COMPATIBILITY_PAIRINGS)
    .filter((v, i, a) => a.findIndex((t) => t.slug === v.slug) === i)
    .map((pairing) => ({
      url: `${SITE_URL}/tools/chronotype-compatibility/${pairing.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  return [...coreTools, ...caffeineDrinks, ...compatibilityPairings];
}

export function getBlogsSitemapEntries(): SitemapEntry[] {
  const now = SITE_UPDATED;

  return blogPosts
    .filter((post) => !REDIRECTED_BLOG_SLUGS.has(post.slug))
    .map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: new Date(post.date || now),
      changeFrequency: "monthly" as const,
      priority: post.slug === "best-circadian-rhythm-apps-2026" ? 0.9 : 0.8,
    }));
}

export function getGuidesSitemapEntries(): SitemapEntry[] {
  const now = SITE_UPDATED;

  const guides: SitemapEntry[] = guidesData
    .filter((guide) => !REDIRECTED_GUIDE_SLUGS.has(guide.slug))
    .map((guide) => ({
      url: `${SITE_URL}/guides/${guide.slug}`,
      lastModified: new Date(guide.date || now),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  const sciences: SitemapEntry[] = scienceArticles.map((article) => ({
    url: `${SITE_URL}/science/${article.slug}`,
    lastModified: new Date(article.date || now),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const books: SitemapEntry[] = booksData.map((book) => ({
    url: `${SITE_URL}/books/${book.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  return [...guides, ...sciences, ...books];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderUrlSetXml(entries: SitemapEntry[]): string {
  const rows = entries
    .map(
      (entry) =>
        `<url>\n<loc>${escapeXml(entry.url)}</loc>\n<lastmod>${entry.lastModified.toISOString()}</lastmod>\n<changefreq>${entry.changeFrequency}</changefreq>\n<priority>${entry.priority}</priority>\n</url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

export function renderSitemapIndexXml(): string {
  const lastmod = SITE_UPDATED.toISOString();
  const rows = CHILD_SITEMAPS.map(
    (name) =>
      `<sitemap>\n<loc>${escapeXml(`${SITE_URL}/${name}`)}</loc>\n<lastmod>${lastmod}</lastmod>\n</sitemap>`
  ).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</sitemapindex>\n`;
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
