import { getCloudflareContext } from "@opennextjs/cloudflare";

import { handleSentenceRequest, type SentenceEnv } from "@/lib/arc-sentence";

/**
 * The ARC app's daily sentence. Everything is in `lib/arc-sentence.ts`; this
 * file only hands it the request and the Worker's bindings.
 *
 * Bindings (wrangler.jsonc): `SENTENCE_LIMITER` (rate limit) and the
 * `OPENROUTER_API_KEY` secret, set with `npx wrangler secret put OPENROUTER_API_KEY`.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const { env } = getCloudflareContext();
  return handleSentenceRequest(request, env as unknown as SentenceEnv);
}
