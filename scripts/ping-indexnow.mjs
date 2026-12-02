/**
 * Submit all URLs from the live sitemap.xml (or its child sitemaps if sitemapindex)
 * to IndexNow (notifies Bing, ChatGPT Search, DuckDuckGo, Yandex, Seznam, and Naver).
 *
 * Run AFTER deploying to production:
 *   npm run indexnow
 */

const HOST = "arccircadian.com";
const KEY = "arc2026indexnow8f4b9c3e7a1d5f02";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

function extractLocs(xml) {
  return Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1].trim()).filter(Boolean);
}

async function fetchXml(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  }
  return res.text();
}

async function main() {
  console.log(`Fetching sitemap from ${SITEMAP_URL}...`);
  const rootXml = await fetchXml(SITEMAP_URL);

  let urlList;
  if (rootXml.includes("<sitemapindex")) {
    const childUrls = extractLocs(rootXml);
    console.log(`Found sitemap index with ${childUrls.length} child sitemaps.`);
    const childXmls = await Promise.all(childUrls.map(fetchXml));
    urlList = Array.from(new Set(childXmls.flatMap(extractLocs)));
  } else {
    urlList = Array.from(new Set(extractLocs(rootXml)));
  }

  if (urlList.length === 0) {
    throw new Error("No <loc> entries found in sitemap");
  }

  console.log(`Submitting ${urlList.length} URLs to IndexNow (${INDEXNOW_ENDPOINT})...`);
  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList,
    }),
  });

  const body = await res.text();
  console.log(`IndexNow response: HTTP ${res.status} ${res.statusText}`);
  if (body) console.log(body);

  if (!res.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("IndexNow submission failed:", err);
  process.exit(1);
});
