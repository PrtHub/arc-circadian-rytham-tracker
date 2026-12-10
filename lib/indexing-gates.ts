import { INDEXED_DRINK_SLUGS } from "@/lib/caffeine-drinks";

export const REDIRECTED_BLOG_SLUGS = new Set<string>([
  "oura-ring-vs-arc-circadian-rhythm-tracker",
]);

export const REDIRECTED_GUIDE_SLUGS = new Set<string>([
  "caffeine-half-life-optimization-guide",
  "morning-sunlight-lux-protocol-guide",
]);

/** Returns true if a blog slug is canonical (not permanently redirected). */
export function isBlogPostIndexable(slug: string): boolean {
  return !REDIRECTED_BLOG_SLUGS.has(slug);
}

/** Returns true if a guide slug is canonical (not permanently redirected). */
export function isGuideIndexable(slug: string): boolean {
  return !REDIRECTED_GUIDE_SLUGS.has(slug);
}

/** Returns true if a caffeine drink page slug is marked for indexing. */
export function isDrinkIndexable(slug: string): boolean {
  return INDEXED_DRINK_SLUGS.has(slug);
}

/**
 * Robots metadata for a page that stays live for visitors but is kept out of
 * Google's index. Links on it are still followed.
 *
 * Templated pages that are mostly the same text as their siblings (drink pages
 * outside INDEXED_DRINK_SLUGS, most sleep-time pages, every /schedules/[slug]
 * page) use it, so Google judges the site on its distinct pages.
 *
 * Spread it in only when a page is not indexable: a `robots` key on a page
 * replaces the layout's robots and googleBot settings entirely.
 */
export const NOINDEX_ROBOTS = { index: false, follow: true } as const;

/**
 * The /bedtime and /wake-up-time pages kept indexable: the most-searched times.
 * Every other time stays live but is noindex. These are also the only
 * sleep-time pages in the sitemap.
 */
export const INDEXED_BEDTIME_SLUGS = new Set<string>([
  "wake-up-at-5am",
  "wake-up-at-6am",
  "wake-up-at-6-30am",
  "wake-up-at-7am",
  "wake-up-at-8am",
]);

export const INDEXED_WAKE_UP_TIME_SLUGS = new Set<string>([
  "bed-at-10pm",
  "bed-at-11pm",
  "bed-at-12am",
]);

/** Returns true if a /bedtime/[slug] page is marked for indexing. */
export function isBedtimePageIndexable(slug: string): boolean {
  return INDEXED_BEDTIME_SLUGS.has(slug);
}

/** Returns true if a /wake-up-time/[slug] page is marked for indexing. */
export function isWakeUpTimePageIndexable(slug: string): boolean {
  return INDEXED_WAKE_UP_TIME_SLUGS.has(slug);
}
