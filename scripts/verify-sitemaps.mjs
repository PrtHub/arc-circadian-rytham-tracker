/**
 * Automated verification for ARC's dynamic XML sitemap architecture.
 * Bundles lib/sitemap-data.ts in memory with esbuild (no temp files) and checks
 * XML validity, dates, route handlers, duplicates, and redirect exclusions.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import esbuild from "esbuild";

const ROOT = process.cwd();
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const UNESCAPED_AMP_RE = /&(?!amp;|lt;|gt;|quot;|apos;)/;

async function loadSitemapModule() {
  const entry = path.join(ROOT, "lib", "sitemap-data.ts");
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    alias: { "@": ROOT },
    logLevel: "silent",
  });

  const code = result.outputFiles[0].text;
  const mod = { exports: {} };
  const require = createRequire(entry);
  const fn = new Function(
    "exports",
    "require",
    "module",
    "__filename",
    "__dirname",
    code
  );
  fn(mod.exports, require, mod, entry, path.dirname(entry));
  return mod.exports;
}

function extractStaticRedirectSources() {
  const configPath = path.join(ROOT, "next.config.ts");
  const sourceText = fs.readFileSync(configPath, "utf8");
  const sources = new Set();

  for (const match of sourceText.matchAll(/source:\s*"([^"]+)"/g)) {
    const p = match[1];
    if (!p.includes(":") && !p.includes("*")) {
      sources.add(p);
    }
  }

  for (const match of sourceText.matchAll(
    /\[\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\]/g
  )) {
    const p = match[1];
    if (!p.includes(":") && !p.includes("*")) {
      sources.add(p);
    }
  }

  return sources;
}

function extractTagValues(xml, tag) {
  const re = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, "g");
  return Array.from(xml.matchAll(re), (m) => m[1]);
}

async function main() {
  const sitemapMod = await loadSitemapModule();
  const {
    SITE_URL,
    SITEMAP_FAMILIES,
    getFamilySitemapEntries,
    getAllSitemapEntries,
    renderUrlSetXml,
    newest,
    w3cDate,
  } = sitemapMod;

  // One sitemap, served at /sitemap.xml; no index and no child sitemaps.
  const sitemapDir = path.join(ROOT, "app", "(sitemap)");
  const routePath = path.join(sitemapDir, "sitemap.xml", "route.ts");
  assert(
    fs.existsSync(routePath),
    `Missing route handler on disk: ${path.relative(ROOT, routePath)}`
  );
  const strayRoutes = fs
    .readdirSync(sitemapDir)
    .filter((name) => name !== "sitemap.xml");
  assert.equal(
    strayRoutes.length,
    0,
    `Only sitemap.xml may be served; remove: ${strayRoutes.join(", ")}`
  );

  const entries = getAllSitemapEntries();
  assert(entries.length > 0, "Sitemap must list at least one URL");
  assert(
    entries.length <= 50000,
    `Sitemap lists ${entries.length} URLs; one file holds at most 50,000`
  );

  const xml = renderUrlSetXml(entries);
  assert(
    xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'),
    "sitemap.xml: missing XML declaration"
  );
  assert(
    xml.includes("<urlset") && xml.includes("</urlset>"),
    "sitemap.xml: missing <urlset> wrapper"
  );
  assert(
    !xml.includes("<sitemapindex"),
    "sitemap.xml: must be a single <urlset>, not a sitemap index"
  );
  assert(
    !xml.includes("<priority>") && !xml.includes("<changefreq>"),
    "sitemap.xml: must not contain <priority> or <changefreq>"
  );
  assert(
    Buffer.byteLength(xml, "utf8") <= 50 * 1024 * 1024,
    "sitemap.xml: larger than the 50 MB limit for one file"
  );

  const locs = extractTagValues(xml, "loc");
  const lastmods = extractTagValues(xml, "lastmod");
  assert.equal(locs.length, entries.length, "sitemap.xml: <loc> count mismatch");
  assert.equal(
    lastmods.length,
    entries.length,
    "sitemap.xml: <lastmod> count mismatch"
  );

  const staticRedirects = extractStaticRedirectSources();
  const seenUrls = new Set();

  for (const rawLoc of locs) {
    assert(
      rawLoc.startsWith(SITE_URL),
      `sitemap.xml: URL does not start with ${SITE_URL}: ${rawLoc}`
    );
    assert(!/\s/.test(rawLoc), `sitemap.xml: URL contains whitespace: ${rawLoc}`);
    assert(
      !UNESCAPED_AMP_RE.test(rawLoc),
      `sitemap.xml: URL contains unescaped '&': ${rawLoc}`
    );
    assert(!seenUrls.has(rawLoc), `sitemap.xml: duplicate URL: ${rawLoc}`);
    seenUrls.add(rawLoc);

    const pathname = rawLoc.slice(SITE_URL.length) || "/";
    assert(
      !staticRedirects.has(pathname),
      `sitemap.xml: redirected URL present in sitemap: ${pathname}`
    );
  }

  for (const lastmod of lastmods) {
    assert(
      ISO_DATETIME_RE.test(lastmod) && !lastmod.includes("Invalid Date"),
      `sitemap.xml: invalid <lastmod> '${lastmod}'`
    );
  }

  console.log("Sitemap verification passed: one sitemap at /sitemap.xml.\n");
  console.log("Section                      | URLs | Newest <lastmod>");
  console.log("-----------------------------+------+-------------------------");
  for (const family of SITEMAP_FAMILIES) {
    const section = getFamilySitemapEntries(family);
    if (section.length === 0) continue;
    const sectionNewest = w3cDate(newest(section.map((e) => e.lastModified)));
    console.log(
      `${family.padEnd(28)} | ${String(section.length).padStart(4)} | ${sectionNewest}`
    );
  }
  console.log("-----------------------------+------+-------------------------");
  console.log(
    `${"TOTAL".padEnd(28)} | ${String(seenUrls.size).padStart(4)} | 0 duplicates, 0 redirects`
  );
}

main().catch((err) => {
  console.error("Sitemap verification failed:", err);
  process.exit(1);
});
