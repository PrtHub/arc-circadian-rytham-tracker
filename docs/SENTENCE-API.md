# ARC daily sentence API

`POST https://arccircadian.com/api/sentence` writes the one-line sentence at the
top of the ARC app's Today screen. The app sends a timing summary; this Worker
holds the OpenRouter key, fixes the model, prompt and token ceiling, and returns
`{ "sentence": "..." }`.

Up to app 2.0.3 the app called OpenRouter itself, with the key compiled into the
app bundle. From 2.0.4 the app holds no key.

| File | What it does |
|---|---|
| `lib/arc-sentence.ts` | Validation, the prompt, the OpenRouter call |
| `app/api/sentence/route.ts` | Hands the request and bindings to the above |
| `wrangler.jsonc` → `ratelimits` | `SENTENCE_LIMITER`: 10 requests a minute per IP |
| `scripts/check-sentence-api.mjs` | Tests, no key or network needed: `npm run check:sentence` |

The app still decides what to accept back (length, tone, a quoted number) in its
own `lib/sentence-guard.ts`, so that can change by OTA without touching this.

## Status

**Live since 2026-12-23** (Worker version `c1be7566`). The Worker already had an
`OPENROUTER_API_KEY` secret, and the endpoint returns real sentences. Note that
`wrangler secret list` printed `[]` even though the secret exists; check with
`npx wrangler versions view <version-id>` instead.

**Open question:** is that secret the same key the app carries up to 2.0.3? If
it is, step 1 below still applies: swap in a new key *before* revoking the old
one, or the endpoint breaks with it.

## Going live, in this order

1. **Use a separate OpenRouter key for this Worker**, with a monthly credit
   limit. Don't reuse the app's old key: that one is in every installed copy of
   2.0.3 and older, and has to be revoked on its own schedule (step 6).
   Replacing the secret is the same command as setting it.
2. In OpenRouter's privacy settings, make sure prompts are not used for training
   or logged. The privacy page promises both.
3. Store the key as a Worker secret:

   ```bash
   npx wrangler secret put OPENROUTER_API_KEY
   ```

4. Deploy: `npm run deploy`.
5. Test it:

   ```bash
   curl -s https://arccircadian.com/api/sentence \
     -H "Content-Type: application/json" \
     -d '{"slot":"dip","chronotype":"bear","wakeTime":"07:10","bedtime":"23:00","minutesIntoPhase":40,"caffeineMg":95,"caffeineEntries":[{"source":"drip_coffee","mg":95,"timeLabel":"08:40"}],"lightMinutesToday":20,"sleepQuality":"good","typicalCrashOffset":470,"language":"en"}'
   ```

   Expect `{"sentence":"..."}`. A `503 unconfigured` means the secret is missing.
   This must work **before app 2.0.4 is released**; until then, 2.0.4 shows its
   written sentences.
6. **Revoke the old app key** once 2.0.3 and older are a small share of users
   (App Store Connect → Analytics → by app version). Those versions then show
   their written sentences, which they already do whenever the call fails.
7. Delete `EXPO_PUBLIC_OPENROUTER_KEY` from the app repo's `.env.local` and from
   EAS environment variables, if it is set there. Nothing reads it any more.

## Privacy

- The request carries timing only: chronotype, wake and bed time, the day's
  caffeine, minutes of daylight, and a good/poor sleep tap.
- Nothing is stored.
- The client IP is used for the rate limit only. It is not logged and not
  forwarded, so OpenRouter sees Cloudflare's address, not the user's.
- Errors log the OpenRouter status code only, never the body, because the body
  can echo the user's day.

## Changing the prompt

Edit `buildSentencePrompt` in `lib/arc-sentence.ts`, run
`npm run check:sentence`, then deploy. It applies to every app version from
2.0.4 at once, with no app update.

## Errors

| Status | Code | Meaning |
|---|---|---|
| 400 | field name | The request failed validation |
| 405 | `method` | Not a POST |
| 413 | `size` | Body over 8 KB |
| 429 | `rate` | Over 10 a minute from one IP |
| 502 | `upstream` / `empty` | OpenRouter failed or returned nothing |
| 503 | `unconfigured` | `OPENROUTER_API_KEY` is not set |
| 504 | `timeout` | OpenRouter took over 7 s |

The app treats every failure the same way: it keeps the written sentence.
