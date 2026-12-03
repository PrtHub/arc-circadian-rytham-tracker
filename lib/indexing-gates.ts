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
