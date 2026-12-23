/**
 * The ARC app's daily sentence, written server-side.
 *
 * The app used to call OpenRouter directly with a key compiled into the app
 * bundle, where anyone could extract it and spend the account's credit on any
 * model. Now the app posts the day's timing summary here and this module holds
 * the key, the model, the prompt and the token ceiling. The endpoint can produce
 * one thing — a short ARC sentence — so a copied request is worth nothing
 * beyond what the app already shows.
 *
 * What stays in the app: normalising the reply and judging it (length, tone, a
 * quoted number). Those are tuned often and ship by OTA; this file changes only
 * when the prompt does.
 *
 * Privacy: the request carries timing only (chronotype, wake and bed time, the
 * day's caffeine, minutes of daylight, a good/poor sleep tap). The client IP is
 * used for rate limiting and nothing else: it is not logged and not forwarded,
 * so OpenRouter sees Cloudflare's address rather than the user's.
 *
 * No imports, and only type syntax Node can strip, so
 * `scripts/check-sentence-api.mjs` can test it without a build.
 */

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "google/gemini-3.1-flash-lite";
const SITE = "https://arccircadian.com";

/** The app gives up after 8 s and keeps its written sentence; finish first. */
const UPSTREAM_TIMEOUT_MS = 7000;
/** A real request is about 600 bytes. */
const MAX_BODY_BYTES = 8192;
/** The app keeps at most two sentences and 180 characters; this only bounds a runaway. */
const MAX_REPLY_CHARS = 600;

export type SentenceSlot = "morning" | "dip";

export interface SentenceContext {
  slot: SentenceSlot;
  chronotype: "lion" | "bear" | "wolf" | "dolphin";
  wakeTime: string;
  bedtime: string;
  minutesIntoPhase: number;
  caffeineMg: number;
  caffeineEntries: { source: string; mg: number; timeLabel: string }[];
  lightMinutesToday: number;
  sleepQuality: "good" | "poor" | null;
  typicalCrashOffset: number | null;
  language: "en" | "de";
}

export interface SentenceLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface SentenceEnv {
  OPENROUTER_API_KEY?: string;
  SENTENCE_LIMITER?: SentenceLimiter;
}

// ── validation ─────────────────────────────────────────────────────────────

const CHRONOTYPES = ["lion", "bear", "wolf", "dolphin"] as const;
const HHMM = /^([01]?\d|2[0-3]):[0-5]\d$/;
/** Drink keys from the app's CAFFEINE_SOURCES, e.g. `drip_coffee`. Never free text. */
const SOURCE = /^[a-z][a-z0-9_]{0,31}$/;
const MAX_ENTRIES = 40;
const DAY_MIN = 1440;

type Parsed = { ok: true; ctx: SentenceContext } | { ok: false; reason: string };

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * A number of the right type, clamped into range.
 *
 * Wrong types are rejected; out-of-range values are clamped. A future app
 * version sending an odd figure should cost a slightly wrong number in the
 * prompt, not the sentence.
 */
function num(v: unknown, max: number): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.min(max, Math.max(0, Math.round(v)));
}

export function parseSentenceContext(input: unknown): Parsed {
  if (!isObj(input)) return { ok: false, reason: "body" };
  const b = input;

  if (b.slot !== "morning" && b.slot !== "dip") return { ok: false, reason: "slot" };
  const chronotype = CHRONOTYPES.find((c) => c === b.chronotype);
  if (!chronotype) return { ok: false, reason: "chronotype" };
  if (typeof b.wakeTime !== "string" || !HHMM.test(b.wakeTime)) return { ok: false, reason: "wakeTime" };
  if (typeof b.bedtime !== "string" || !HHMM.test(b.bedtime)) return { ok: false, reason: "bedtime" };

  const minutesIntoPhase = num(b.minutesIntoPhase, DAY_MIN);
  const caffeineMg = num(b.caffeineMg, 5000);
  const lightMinutesToday = num(b.lightMinutesToday, DAY_MIN);
  if (minutesIntoPhase === null) return { ok: false, reason: "minutesIntoPhase" };
  if (caffeineMg === null) return { ok: false, reason: "caffeineMg" };
  if (lightMinutesToday === null) return { ok: false, reason: "lightMinutesToday" };

  if (!Array.isArray(b.caffeineEntries) || b.caffeineEntries.length > MAX_ENTRIES) {
    return { ok: false, reason: "caffeineEntries" };
  }
  const caffeineEntries: SentenceContext["caffeineEntries"] = [];
  for (const e of b.caffeineEntries) {
    if (!isObj(e)) return { ok: false, reason: "caffeineEntries" };
    const mg = num(e.mg, 2000);
    if (typeof e.source !== "string" || !SOURCE.test(e.source)) return { ok: false, reason: "source" };
    if (typeof e.timeLabel !== "string" || !HHMM.test(e.timeLabel)) return { ok: false, reason: "timeLabel" };
    if (mg === null) return { ok: false, reason: "mg" };
    caffeineEntries.push({ source: e.source, mg, timeLabel: e.timeLabel });
  }

  const sq = b.sleepQuality ?? null;
  if (sq !== null && sq !== "good" && sq !== "poor") return { ok: false, reason: "sleepQuality" };

  let typicalCrashOffset: number | null = null;
  if (b.typicalCrashOffset != null) {
    typicalCrashOffset = num(b.typicalCrashOffset, DAY_MIN);
    if (typicalCrashOffset === null) return { ok: false, reason: "typicalCrashOffset" };
  }

  const language = typeof b.language === "string" && b.language.toLowerCase().startsWith("de") ? "de" : "en";

  return {
    ok: true,
    ctx: {
      slot: b.slot,
      chronotype,
      wakeTime: b.wakeTime,
      bedtime: b.bedtime,
      minutesIntoPhase,
      caffeineMg,
      caffeineEntries,
      lightMinutesToday,
      sleepQuality: sq,
      typicalCrashOffset,
      language,
    },
  };
}

// ── the prompt ─────────────────────────────────────────────────────────────
// Moved verbatim from the app's services/ai-service.ts (ARC 2.0.3).

const LANG_INSTRUCTION: Record<SentenceContext["language"], string> = {
  en: "You must respond in English.",
  de: "You must respond in German. / Du musst auf Deutsch antworten.",
};

export function buildSentencePrompt(ctx: SentenceContext): string {
  const caffeine =
    ctx.caffeineEntries.length > 0
      ? ctx.caffeineEntries.map((e) => `${e.mg}mg ${e.source} at ${e.timeLabel}`).join(", ")
      : "none today";

  const pattern =
    ctx.typicalCrashOffset != null
      ? `Their energy usually dips about ${Math.round(ctx.typicalCrashOffset / 60)} hours after waking.`
      : "";

  const framing =
    ctx.slot === "dip"
      ? `They are ${ctx.minutesIntoPhase} minutes into their energy dip right now.`
      : "They have recently woken and are starting their day.";

  return `${LANG_INSTRUCTION[ctx.language]}

You are the voice of ARC, an app about daytime energy and circadian timing.
The user is a ${ctx.chronotype} chronotype. Wake ${ctx.wakeTime}, bed ${ctx.bedtime}.
${framing}
${pattern}

Right now:
- Active caffeine: ${Math.round(ctx.caffeineMg)}mg
- Caffeine today: ${caffeine}
- Daylight today: ${ctx.lightMinutesToday} minutes
- Last night (self-rated): ${ctx.sleepQuality ?? "not rated"}

Write ONE OR TWO short sentences, at most 18 words in total, explaining why they
feel how they feel right now — naming the mechanism (adenosine, cortisol, light
anchoring, caffeine half-life) in plain words.

Rules:
- Two sentences at most, and the second is an implication, never an instruction.
  The best line in the app is shaped exactly this way: "You're 40 minutes into
  your energy dip. This is adenosine, not laziness."
- AT MOST 18 WORDS. The written copy runs 7 to 25 words; past 18 this wraps to
  four lines at 33 pt and pushes the rest of the screen off the bottom.
- QUOTE ONE NUMBER from the data above — the minutes, the milligrams, the hours.
  "You're 40 minutes into your dip" is the whole point; a sentence naming only
  mechanisms says nothing the app could not have written in advance.
- NEVER characterise the person. No "poor", "lack", "insufficient", "struggling",
  "failing", "not enough". Naming a rough night is fine — "You slept badly" is
  the app's own copy — but the fault is never theirs. The signature line is
  "This is adenosine, not laziness", and that is the voice.
- Never say "Great job", "Remember to", "Make sure", or any encouragement.
- Never mention data you were not given, and never say data is missing.
- Sound like a knowledgeable friend stating a fact, not a wellness app.`;
}

// ── the handler ────────────────────────────────────────────────────────────

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });

/**
 * POST /api/sentence → `{ sentence }`.
 *
 * Errors are short codes; the app treats any failure the same way (it keeps
 * the written sentence), so there is nothing to gain from detail.
 */
export async function handleSentenceRequest(
  request: Request,
  env: SentenceEnv,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== "POST") return json(405, { error: "method" }, { Allow: "POST" });

  /*
   * Rate limit first, before any parsing, so junk is throttled too. Keyed on the
   * client IP, which goes no further than this call. A real install makes at
   * most two requests a day; the limit is per IP to allow for shared addresses.
   */
  if (env.SENTENCE_LIMITER) {
    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const { success } = await env.SENTENCE_LIMITER.limit({ key: ip });
    if (!success) return json(429, { error: "rate" }, { "Retry-After": "60" });
  }

  const declared = Number(request.headers.get("Content-Length") ?? "0");
  if (declared > MAX_BODY_BYTES) return json(413, { error: "size" });
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return json(413, { error: "size" });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json(400, { error: "json" });
  }
  const parsed = parseSentenceContext(body);
  if (!parsed.ok) return json(400, { error: parsed.reason });

  const key = env.OPENROUTER_API_KEY;
  if (!key) return json(503, { error: "unconfigured" });

  let upstream: Response;
  try {
    upstream = await fetcher(OPENROUTER_URL, {
      method: "POST",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": SITE,
        "X-Title": "ARC",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 80,
        temperature: 0.6,
        messages: [
          { role: "system", content: buildSentencePrompt(parsed.ctx) },
          { role: "user", content: "One sentence." },
        ],
      }),
    });
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return json(timedOut ? 504 : 502, { error: timedOut ? "timeout" : "upstream" });
  }

  if (!upstream.ok) {
    // Status only: the body can echo the prompt, which is the user's day.
    console.error(`sentence: OpenRouter ${upstream.status}`);
    return json(502, { error: "upstream" });
  }

  let sentence = "";
  try {
    const data = (await upstream.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = data.choices?.[0]?.message?.content;
    sentence = typeof content === "string" ? content.trim().slice(0, MAX_REPLY_CHARS) : "";
  } catch {
    return json(502, { error: "upstream" });
  }
  if (!sentence) return json(502, { error: "empty" });

  return json(200, { sentence });
}
