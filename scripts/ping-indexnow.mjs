/**
 * Submit all URLs from the live sitemap.xml to IndexNow
 * (notifies Bing, ChatGPT Search, DuckDuckGo, Yandex, Seznam, and Naver in one call).
 *
 * Run AFTER deploying to production:
 *   npm run indexnow
 */

const HOST = "arccircadian.com";
const KEY = "arc2026indexnow8f4b9c3e7a1d5f02";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

async function main() {
  console.log(`Fetching sitemap from ${SITEMAP_URL}...`);
  const sitemapRes = await fetch(SITEMAP_URL);
  if (!sitemapRes.ok) {
    throw new Error(`Failed to fetch sitemap: HTTP ${sitemapRes.status}`);
  }

  const xml = await sitemapRes.text();
  const urlList = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1].trim()).filter(
    Boolean
  );

  if (urlList.length === 0) {
    throw new Error("No <loc> entries found in sitemap.xml");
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
