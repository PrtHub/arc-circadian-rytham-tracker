/**
 * Automated verification for ARC's sitemap: one file at /sitemap.xml, served by
 * app/sitemap.ts (Next.js writes the XML). Bundles lib/sitemap-data.ts in memory
 * with esbuild (no temp files) and checks the URL list: one source for
 * /sitemap.xml, URL count, host, characters, dates, duplicates, and redirect
 * exclusions.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import esbuild from "esbuild";

const ROOT = process.cwd();
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
// Characters that would need escaping in a sitemap <loc>; none of ours should have them.
const XML_SPECIAL_RE = /[&<>"']/;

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

/** Every file or folder under dir whose name starts with "sitemap". */
function findSitemapSources(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.name.toLowerCase().startsWith("sitemap")) found.push(full);
    else if (entry.isDirectory()) found.push(...findSitemapSources(full));
  }
  return found;
}

async function main() {
  const sitemapMod = await loadSitemapModule();
  const {
    SITE_URL,
    SITEMAP_FAMILIES,
    getFamilySitemapEntries,
    getAllSitemapEntries,
    newest,
    w3cDate,
  } = sitemapMod;

  // One sitemap: app/sitemap.ts, which Next.js serves at /sitemap.xml.
  // Anything else named sitemap* under app/ (an index, child sitemaps, a
  // sitemap.xml route) or a public/sitemap.xml would compete with it.
  const sitemapFile = path.join(ROOT, "app", "sitemap.ts");
  assert(fs.existsSync(sitemapFile), "Missing app/sitemap.ts");
  const strays = findSitemapSources(path.join(ROOT, "app"))
    .filter((p) => p !== sitemapFile)
    .concat(
      fs.existsSync(path.join(ROOT, "public", "sitemap.xml"))
        ? [path.join(ROOT, "public", "sitemap.xml")]
        : []
    )
    .map((p) => path.relative(ROOT, p));
  assert.equal(
    strays.length,
    0,
    `Only app/sitemap.ts may serve the sitemap; remove: ${strays.join(", ")}`
  );

  const entries = getAllSitemapEntries();
  assert(entries.length > 0, "Sitemap must list at least one URL");
  assert(
    entries.length <= 50000,
    `Sitemap lists ${entries.length} URLs; one file holds at most 50,000`
  );

  const staticRedirects = extractStaticRedirectSources();
  const seenUrls = new Set();

  for (const { url, lastModified } of entries) {
    assert(
      url.startsWith(SITE_URL),
      `sitemap: URL does not start with ${SITE_URL}: ${url}`
    );
    assert(!/\s/.test(url), `sitemap: URL contains whitespace: ${url}`);
    assert(
      !XML_SPECIAL_RE.test(url),
      `sitemap: URL contains a character that needs XML escaping: ${url}`
    );
    assert(!seenUrls.has(url), `sitemap: duplicate URL: ${url}`);
    seenUrls.add(url);

    const pathname = url.slice(SITE_URL.length) || "/";
    assert(
      !staticRedirects.has(pathname),
      `sitemap: redirected URL present in sitemap: ${pathname}`
    );

    const lastmod = w3cDate(lastModified);
    assert(
      lastModified instanceof Date &&
        !Number.isNaN(lastModified.getTime()) &&
        ISO_DATETIME_RE.test(lastmod),
      `sitemap: invalid lastModified for ${url}: '${lastModified}'`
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
