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
    renderSitemapIndexXml,
    renderUrlSetXml,
    newest,
    w3cDate,
  } = sitemapMod;

  const indexXml = renderSitemapIndexXml();
  assert(
    indexXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'),
    "Sitemap index must start with UTF-8 XML declaration"
  );
  assert(
    indexXml.includes("<sitemapindex") && indexXml.includes("</sitemapindex>"),
    "Sitemap index must wrap entries in <sitemapindex>...</sitemapindex>"
  );

  const indexLocs = extractTagValues(indexXml, "loc");
  const indexLastmods = extractTagValues(indexXml, "lastmod");
  assert.equal(
    indexLocs.length,
    indexLastmods.length,
    "Every <sitemap> in index must have a <lastmod>"
  );

  for (const d of indexLastmods) {
    assert(
      ISO_DATETIME_RE.test(d) && !d.includes("Invalid Date"),
      `Invalid index <lastmod>: ${d}`
    );
  }

  const nonEmptyFamilies = [];
  for (const family of SITEMAP_FAMILIES) {
    const entries = getFamilySitemapEntries(family);
    const expectedLoc = `${SITE_URL}/sitemap-${family}.xml`;
    if (entries.length === 0) {
      assert(
        !indexLocs.includes(expectedLoc),
        `Empty family '${family}' must not appear in sitemap index`
      );
    } else {
      assert(
        indexLocs.includes(expectedLoc),
        `Non-empty family '${family}' missing from sitemap index`
      );
      nonEmptyFamilies.push({ family, entries });
    }
  }

  assert.equal(
    indexLocs.length,
    nonEmptyFamilies.length,
    "Sitemap index count must match non-empty families count"
  );

  const staticRedirects = extractStaticRedirectSources();
  const seenUrls = new Set();
  const summaryRows = [];

  for (const { family, entries } of nonEmptyFamilies) {
    const filename = `sitemap-${family}.xml`;
    const routePath = path.join(ROOT, "app", "(sitemap)", filename, "route.ts");
    assert(
      fs.existsSync(routePath),
      `Missing route handler on disk: ${path.relative(ROOT, routePath)}`
    );

    const urlsetXml = renderUrlSetXml(entries);
    assert(
      urlsetXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'),
      `${filename}: missing XML declaration`
    );
    assert(
      urlsetXml.includes("<urlset") && urlsetXml.includes("</urlset>"),
      `${filename}: missing <urlset> wrapper`
    );
    assert(
      !urlsetXml.includes("<priority>") && !urlsetXml.includes("<changefreq>"),
      `${filename}: must not contain <priority> or <changefreq>`
    );

    const locs = extractTagValues(urlsetXml, "loc");
    const lastmods = extractTagValues(urlsetXml, "lastmod");
    assert.equal(
      locs.length,
      entries.length,
      `${filename}: <loc> count mismatch`
    );
    assert.equal(
      lastmods.length,
      entries.length,
      `${filename}: <lastmod> count mismatch`
    );

    for (const rawLoc of locs) {
      assert(
        rawLoc.startsWith(SITE_URL),
        `${filename}: URL does not start with ${SITE_URL}: ${rawLoc}`
      );
      assert(
        !/\s/.test(rawLoc),
        `${filename}: URL contains whitespace: ${rawLoc}`
      );
      assert(
        !UNESCAPED_AMP_RE.test(rawLoc),
        `${filename}: URL contains unescaped '&': ${rawLoc}`
      );

      assert(
        !seenUrls.has(rawLoc),
        `${filename}: duplicate URL found across sitemaps: ${rawLoc}`
      );
      seenUrls.add(rawLoc);

      const pathname = rawLoc.slice(SITE_URL.length) || "/";
      assert(
        !staticRedirects.has(pathname),
        `${filename}: redirected URL present in sitemap: ${pathname}`
      );
    }

    for (const lastmod of lastmods) {
      assert(
        ISO_DATETIME_RE.test(lastmod) && !lastmod.includes("Invalid Date"),
        `${filename}: invalid <lastmod> '${lastmod}'`
      );
    }

    const familyNewest = w3cDate(newest(entries.map((e) => e.lastModified)));
    summaryRows.push({
      filename,
      count: entries.length,
      newestLastmod: familyNewest,
    });
  }

  assert(seenUrls.size > 0, "Total unique sitemap URLs must be > 0");

  console.log("Sitemap verification passed.\n");
  console.log("Child Sitemap                | URLs | Newest <lastmod>");
  console.log("-----------------------------+------+-------------------------");
  for (const row of summaryRows) {
    console.log(
      `${row.filename.padEnd(28)} | ${String(row.count).padStart(4)} | ${row.newestLastmod}`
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
