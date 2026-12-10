import { blogPosts } from "@/lib/blog-data";
import { chronotypeDetails } from "@/lib/chronotype-data";
import { audienceDetails } from "@/lib/audience-data";
import { scienceArticles } from "@/lib/science-data";
import { booksData } from "@/lib/book-data";
import { guidesData } from "@/lib/guides-data";
import { CAFFEINE_DRINKS } from "@/lib/caffeine-drinks";
import { COMPATIBILITY_PAIRINGS } from "@/lib/chronotype-compatibility-data";
import {
  INDEXED_BEDTIME_SLUGS,
  INDEXED_WAKE_UP_TIME_SLUGS,
  isBlogPostIndexable,
  isDrinkIndexable,
  isGuideIndexable,
} from "@/lib/indexing-gates";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://arccircadian.com";

// Fallback release date for static pages without an explicit content date.
export const SITE_UPDATED = new Date("2026-12-02T00:00:00.000Z");

export const SITEMAP_FAMILIES = [
  "core",
  "chronotypes",
  "tools",
  "blogs",
  "guides",
  "science",
  "books",
] as const;

export type SitemapFamily = (typeof SITEMAP_FAMILIES)[number];

export interface SitemapEntry {
  url: string;
  lastModified: Date;
}

/** Parses a date input into a valid Date, falling back when missing or invalid. */
export function toValidDate(
  value: Date | string | undefined,
  fallback: Date = SITE_UPDATED
): Date {
  if (!value) return fallback;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

/** Formats a date input as an ISO-8601 W3C datetime string. */
export function w3cDate(value: Date | string | undefined): string {
  return toValidDate(value).toISOString();
}

/** Returns the newest valid Date from a list, or fallback when empty. */
export function newest(
  dates: Array<Date | string | undefined>,
  fallback: Date = SITE_UPDATED
): Date {
  let latest: Date | null = null;
  for (const item of dates) {
    if (!item) continue;
    const candidate = item instanceof Date ? item : new Date(item);
    if (Number.isNaN(candidate.getTime())) continue;
    if (!latest || candidate.getTime() > latest.getTime()) {
      latest = candidate;
    }
  }
  return latest ?? fallback;
}

export function getChronotypesSitemapEntries(): SitemapEntry[] {
  const chronotypes: SitemapEntry[] = [
    ...Object.keys(chronotypeDetails).map((slug) => ({
      url: `${SITE_URL}/chronotype/${slug}`,
      lastModified: SITE_UPDATED,
    })),
    {
      url: `${SITE_URL}/chronotype/wolf-working-9-to-5`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/chronotype/bear-working-9-to-5`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/chronotype/lion-working-9-to-5`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/chronotype/dolphin-working-9-to-5`,
      lastModified: SITE_UPDATED,
    },
  ];

  return chronotypes;
}

export function getToolsSitemapEntries(): SitemapEntry[] {
  const coreTools: SitemapEntry[] = [
    { url: `${SITE_URL}/tools/caffeine-calculator`, lastModified: SITE_UPDATED },
    { url: `${SITE_URL}/tools/chronotype-quiz`, lastModified: SITE_UPDATED },
    { url: `${SITE_URL}/tools/fatigue-diagnostic`, lastModified: SITE_UPDATED },
    {
      url: `${SITE_URL}/tools/circadian-reset-planner`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/tools/melatonin-timing-calculator`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/tools/sleep-cycle-calculator`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/tools/daily-schedule-generator`,
      lastModified: SITE_UPDATED,
    },
    { url: `${SITE_URL}/tools/nap-calculator`, lastModified: SITE_UPDATED },
    { url: `${SITE_URL}/tools/jetlag-planner`, lastModified: SITE_UPDATED },
    { url: `${SITE_URL}/tools/sunlight-calculator`, lastModified: SITE_UPDATED },
    {
      url: `${SITE_URL}/tools/chronotype-compatibility`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/tools/social-jetlag-calculator`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/tools/sleep-debt-calculator`,
      lastModified: SITE_UPDATED,
    },
    {
      url: `${SITE_URL}/tools/chronotype-visualizer`,
      lastModified: SITE_UPDATED,
    },
    { url: `${SITE_URL}/tools/sleep-cocktail`, lastModified: SITE_UPDATED },
    {
      url: `${SITE_URL}/tools/daylight-saving-time-planner`,
      lastModified: SITE_UPDATED,
    },
  ];

  const caffeineDrinks: SitemapEntry[] = CAFFEINE_DRINKS.filter((drink) =>
    isDrinkIndexable(drink.slug)
  ).map((drink) => ({
    url: `${SITE_URL}/tools/caffeine-calculator/${drink.slug}`,
    lastModified: SITE_UPDATED,
  }));

  const compatibilityPairings: SitemapEntry[] = Object.values(
    COMPATIBILITY_PAIRINGS
  )
    .filter((v, i, a) => a.findIndex((t) => t.slug === v.slug) === i)
    .map((pairing) => ({
      url: `${SITE_URL}/tools/chronotype-compatibility/${pairing.slug}`,
      lastModified: SITE_UPDATED,
    }));

  // Only the sleep-time pages kept indexable; the rest are noindex.
  const sleepTimes: SitemapEntry[] = [
    ...[...INDEXED_BEDTIME_SLUGS].map((slug) => `/bedtime/${slug}`),
    ...[...INDEXED_WAKE_UP_TIME_SLUGS].map((slug) => `/wake-up-time/${slug}`),
  ].map((path) => ({ url: `${SITE_URL}${path}`, lastModified: SITE_UPDATED }));

  return [...coreTools, ...caffeineDrinks, ...compatibilityPairings, ...sleepTimes];
}

export function getBlogsSitemapEntries(): SitemapEntry[] {
  return blogPosts
    .filter((post) => isBlogPostIndexable(post.slug))
    .map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: toValidDate(post.date),
    }));
}

export function getGuidesSitemapEntries(): SitemapEntry[] {
  return guidesData
    .filter((guide) => isGuideIndexable(guide.slug))
    .map((guide) => ({
      url: `${SITE_URL}/guides/${guide.slug}`,
      lastModified: toValidDate(guide.date),
    }));
}

export function getScienceSitemapEntries(): SitemapEntry[] {
  return scienceArticles.map((article) => ({
    url: `${SITE_URL}/science/${article.slug}`,
    lastModified: toValidDate(article.date),
  }));
}

export function getBooksSitemapEntries(): SitemapEntry[] {
  return booksData.map((book) => ({
    url: `${SITE_URL}/books/${book.slug}`,
    lastModified: SITE_UPDATED,
  }));
}

export function getCoreSitemapEntries(): SitemapEntry[] {
  const blogNewest = newest(getBlogsSitemapEntries().map((e) => e.lastModified));
  const guidesNewest = newest(
    getGuidesSitemapEntries().map((e) => e.lastModified)
  );
  const scienceNewest = newest(
    getScienceSitemapEntries().map((e) => e.lastModified)
  );
  const booksNewest = newest(
    getBooksSitemapEntries().map((e) => e.lastModified)
  );
  const toolsNewest = newest(
    getToolsSitemapEntries().map((e) => e.lastModified)
  );
  const siteNewest = newest([
    blogNewest,
    guidesNewest,
    scienceNewest,
    booksNewest,
    toolsNewest,
    SITE_UPDATED,
  ]);

  const primaryHubs: SitemapEntry[] = [
    { url: SITE_URL, lastModified: siteNewest },
    { url: `${SITE_URL}/site-map`, lastModified: siteNewest },
    { url: `${SITE_URL}/tools`, lastModified: toolsNewest },
    { url: `${SITE_URL}/blog`, lastModified: blogNewest },
    { url: `${SITE_URL}/guides`, lastModified: guidesNewest },
    { url: `${SITE_URL}/science`, lastModified: scienceNewest },
    { url: `${SITE_URL}/books`, lastModified: booksNewest },
    { url: `${SITE_URL}/about`, lastModified: SITE_UPDATED },
    { url: `${SITE_URL}/support`, lastModified: SITE_UPDATED },
    { url: `${SITE_URL}/privacy`, lastModified: SITE_UPDATED },
    { url: `${SITE_URL}/terms`, lastModified: SITE_UPDATED },
    { url: `${SITE_URL}/schedules`, lastModified: SITE_UPDATED },
  ];

  const audiences: SitemapEntry[] = Object.keys(audienceDetails).map(
    (slug) => ({
      url: `${SITE_URL}/for/${slug}`,
      lastModified: SITE_UPDATED,
    })
  );

  return [...primaryHubs, ...audiences];
}

export function getFamilySitemapEntries(family: SitemapFamily): SitemapEntry[] {
  switch (family) {
    case "core":
      return getCoreSitemapEntries();
    case "chronotypes":
      return getChronotypesSitemapEntries();
    case "tools":
      return getToolsSitemapEntries();
    case "blogs":
      return getBlogsSitemapEntries();
    case "guides":
      return getGuidesSitemapEntries();
    case "science":
      return getScienceSitemapEntries();
    case "books":
      return getBooksSitemapEntries();
  }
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
        `<url>\n<loc>${escapeXml(entry.url)}</loc>\n<lastmod>${w3cDate(entry.lastModified)}</lastmod>\n</url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

export function renderSitemapIndexXml(): string {
  const rows: string[] = [];

  for (const family of SITEMAP_FAMILIES) {
    const entries = getFamilySitemapEntries(family);
    if (entries.length === 0) continue;
    const lastmod = w3cDate(newest(entries.map((e) => e.lastModified)));
    rows.push(
      `<sitemap>\n<loc>${escapeXml(`${SITE_URL}/sitemap-${family}.xml`)}</loc>\n<lastmod>${lastmod}</lastmod>\n</sitemap>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</sitemapindex>\n`;
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control":
        "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

export function sitemapIndexResponse(): Response {
  return xmlResponse(renderSitemapIndexXml());
}

export function familySitemapResponse(family: SitemapFamily): Response {
  return xmlResponse(renderUrlSetXml(getFamilySitemapEntries(family)));
}
