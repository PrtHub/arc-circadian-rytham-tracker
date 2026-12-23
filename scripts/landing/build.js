#!/usr/bin/env node
/**
 * Builds the arccircadian.com home page from the app itself.
 *
 *   npm run landing          → writes the page into this site, and a standalone
 *                              copy to scripts/landing/dist/index.html
 *   npm run landing:check    → also full-page screenshots, for a look
 *
 * It reads the app repo (ARC_APP, default D:/apps/chrono next to this one):
 * the App Store generator's screens, the locales, the engine. The film and the
 * closing band are rendered there too (see scripts/landing/README.md).
 *
 * ## Why a build, not a hand-written page
 *
 * The site that was live said "Afternoon dip" after the app said "Energy dip",
 * "$39.99" after the price moved, and "50% of people are Bears" beside an app
 * that says 55. Every one of those is a second copy of something the app already
 * states, edited in one place and not the other.
 *
 * So nothing the app states is written here:
 *
 * - **Phones** are the App Store generator's own screen functions, run against
 *   the locale files — the same markup as the store screenshots.
 * - **App copy** (phase labels, the cutoff label, chronotype names and blurbs,
 *   the caffeine questions, drink names) is read through `S()`, and a missing
 *   key fails the build.
 * - **The calculator** is `lib/cutoff.ts` and `lib/caffeine.ts`, compiled, so it
 *   gives the answer the app gives.
 * - **Prices** are the paywall's own fallbacks, which `check-logic` already keeps
 *   in step with each other.
 * - **Chronotype facts and palettes** come from `steps.tsx`, `lib/protocol.ts`
 *   and `tokens.js`.
 *
 * Only the marketing copy lives in `scripts/landing/src/page.html`.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");
const { createRequire } = require("module");

/* The app repo, whose generator, locales and engine the page is built from. */
const ROOT = path.resolve(process.env.ARC_APP || path.join(__dirname, "..", "..", "..", "..", "apps", "chrono"));
if (!fs.existsSync(path.join(ROOT, "appstore", "generator", "frames.js"))) {
  console.error(`\n  ✗ ${ROOT} is not the ARC app repo; set ARC_APP to it\n`);
  process.exit(1);
}
/* Its tools too (sharp, puppeteer), the versions the generator runs with. */
const appRequire = createRequire(path.join(ROOT, "package.json"));
const sharp = appRequire("sharp");
/* This website repo, which the page is written into. */
const SITE_ROOT = path.resolve(__dirname, "..", "..");
const GEN = path.join(ROOT, "appstore", "generator");
const OUT = path.join(__dirname, "dist");
const MEDIA = path.join(OUT, "media");
const LANG = "en";
const CHECK = process.argv.includes("--check");
/* `--no-site` builds dist/ only, without touching the site. */
const SITE_REPO = process.argv.includes("--no-site") ? "" : SITE_ROOT;

/* The head needs the absolute address; the page's own links stay relative. */
const ORIGIN = "https://arccircadian.com";
const SITE = "";
const APP_STORE_URL =
  "https://apps.apple.com/us/app/arc-circadian-rhythm-tracker/id6758214892";
const APP_STORE_ID = "6758214892";

const fail = (msg) => {
  console.error(`\n  ✗ ${msg}\n`);
  process.exit(1);
};
const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/* ── strings, merged exactly as the store generator merges them ─────────── */

function buildStrings(lang) {
  const read = (f) =>
    JSON.parse(fs.readFileSync(path.join(ROOT, "locales", lang, f), "utf8"));
  return { ...read("common.json"), ...read("app.json"), onboarding: read("onboarding.json") };
}
const STRINGS = buildStrings(LANG);

/* ── the real screens ────────────────────────────────────────────────────── */

/*
 * Everything in frames.js above the captions is pure: palettes, the persona's
 * day, and functions that return markup. It reads three custom properties off
 * the document to learn the device, so those are answered here for an iPhone.
 */
const framesSrc = fs.readFileSync(path.join(GEN, "frames.js"), "utf8");
const pureEnd = framesSrc.indexOf("const CAPTIONS");
if (pureEnd < 0) fail("frames.js: cannot find `const CAPTIONS` to cut at");

/*
 * The winter frame lives below the captions (the reels must not pick it up), but
 * it is one self-contained function over helpers that sit above them, so it is
 * lifted out on its own: the page's winter phone is the store's winter frame 01.
 */
const winterSrc = (framesSrc.slice(pureEnd).match(/\nfunction winterFrame\(W\) \{[\s\S]*?\n\}\n/) || [])[0];
if (!winterSrc) fail("frames.js: cannot find `function winterFrame(W)`");

/*
 * Frames 01 and 02 are computed: day.js and winter.js run the app's own engine
 * and assert what it returns, exactly as export.js hands them to the deck.
 */
const DAYFACTS = require(path.join(GEN, "day.js")).dayFacts();
const WINTER = require(path.join(GEN, "winter.js")).winterFacts();

/*
 * The redesigned screens (`screens.js`) draw from two more things export.js
 * hands the deck: the app's palettes (`TOKENS`, tokens.js itself) and its
 * drawings (`ART`: Scene, Animal, Icon and RevealDial rendered by art.js).
 */
const tokens = require(path.join(ROOT, "constants", "tokens.js"));
const TOKENS = { phase: tokens.phase, chronotype: tokens.chronotype };
const ART = require(path.join(GEN, "art.js")).art({
  widths: [393],
  palettes: tokens.phase,
  chronoPalette: tokens.chronotype.bear,
  dials: { [LANG]: (({ midnight, six, noon, eighteen }) => [midnight, six, noon, eighteen])(STRINGS.onboarding.identity.dial) },
  peak: [DAYFACTS.identity.peakStart, DAYFACTS.identity.peakEnd],
});

/*
 * The screens' few Ionicons are glyphs from the font the app ships. On a web
 * page that font is a 390 KB download for six shapes, so they are drawn as
 * inline SVG instead, out of the same font file.
 */
{
  const ION = path.join(ROOT, "node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons");
  const glyphs = JSON.parse(fs.readFileSync(path.join(ION, "glyphmaps/Ionicons.json"), "utf8"));
  ART.ion = require("./ttf-glyphs").glyphSvgs(
    path.join(ION, "Fonts/Ionicons.ttf"),
    Object.fromEntries(Object.keys(ART.ion).map((n) => [n, glyphs[n]])),
  );
}

const DEVICE = { "--ar": "1320/2868", "--pt": "393", "--corner-pt": "55" };
const ctx = vm.createContext({
  window: { STRINGS, LANG, DAYFACTS, WINTER, TOKENS, ART },
  document: { documentElement: {} },
  getComputedStyle: () => ({ getPropertyValue: (n) => DEVICE[n] ?? "" }),
});
/* screens.js loads before frames.js in the generator too; it calls frames.js's helpers at draw time. */
const G = vm.runInContext(
  fs.readFileSync(path.join(GEN, "screens.js"), "utf8") + "\n" +
    framesSrc.slice(0, pureEnd) + winterSrc +
    "\n;({ FRAMES, PHASE, SKY, DAY, MISSES, S, clockText, statusTime, winterFrame, dur, HOME_DATE: CHROME.homeDate," +
    " llIdentity, llAnimal, llPal, llToday, llAsk, llAskThread, llAskChips, llYourDay })",
  ctx,
);

const frameById = Object.fromEntries(G.FRAMES.map((f) => [f.file, f]));

/*
 * The clock in each screen's status bar, so the time printed beside a phone is
 * the time on it. Asserted against the rendered markup below.
 */
const MOMENTS = [
  { id: "01-why-youre-tired", at: DAYFACTS.rise.now },
  { id: "02-last-safe-coffee", at: DAYFACTS.peak.now },
  { id: "03-learns-your-dip", at: DAYFACTS.dip.now },
  { id: "04-see-it-working", at: DAYFACTS.evening.now },
  { id: "05-home-screen", at: DAYFACTS.wind.now },
  { id: "06-your-day", at: 22 * 60 + 40 },
];

/*
 * 2.0.4's Your day, last thing at night: a screen the store deck has no frame
 * for, so the page gives it one, drawn by screens.js from the same persona's
 * day. Everything on it is what the other moments show happened: up at 7:00,
 * the light ask closed at 25 minutes, the 8:30 coffee, three energy check-ins
 * (Trends' "3 check-ins today"), and no walk, which the plan never ticked.
 */
{
  const D = G.DAY;
  const day = (d) => new Date(2025, 9, d).toLocaleDateString(LANG, { weekday: "short" }) + " " + d;
  const mins = (n) => G.S("day.sub.minutes_" + (n === 1 ? "one" : "other"), { count: n });
  const energy = (at, level) => ({ time: G.clockText(at), icon: "bolt", title: G.S("day.kind.energy"), sub: G.S("energyCheckin." + level), edit: true });
  G.FRAMES.push({
    file: "06-your-day", phase: "windDown",
    cap: "Forgot to log<br><em>something?</em>",
    sub: "Your day shows everything you logged, in order. Add what you missed or fix a time, and ARC updates the rest.",
    phone: { dx: 6, rot: 2.5 },
    objs: [], pops: [],
    screen: () => G.llYourDay({
      phase: "windDown", now: 22 * 60 + 40, date: G.HOME_DATE,
      tabs: [day(12), day(13), G.S("day.today")],
      rows: [
        { time: G.S("day.night"), icon: "moon", title: G.S("day.kind.sleep"), sub: G.dur(8 * 60), edit: true },
        { time: G.clockText(D.wakeMin), icon: "today", title: G.S("day.kind.wake"), sub: G.S("day.sub.wakeGiven"), edit: true },
        { time: G.clockText(DAYFACTS.rise.hero.at), icon: "sun", title: G.S("day.kind.light"), sub: mins(DAYFACTS.peak.sentenceParams.minutes), edit: true },
        { time: G.clockText(8 * 60 + 30), icon: "cup", title: G.S("caffeineSheet.drinks.drip_coffee"), sub: G.S("day.sub.mg", { mg: 95 }), edit: true },
        energy(9 * 60 + 40, "high"),
        energy(D.dipAtMin, "low"),
        energy(DAYFACTS.evening.now, "medium"),
      ],
      add: [["cup", G.S("today.log.coffee")], ["sun", G.S("today.log.light")], ["walk", G.S("day.kind.move")],
        ["pause", G.S("day.kind.rest")], ["focus", G.S("day.kind.focus")], ["bolt", G.S("today.log.energy")]],
    }),
  });
  frameById["06-your-day"] = G.FRAMES[G.FRAMES.length - 1];
}

/* The one line under each moment's headline. Marketing copy — the facts are the app's. */
const LINE = {
  "01-why-youre-tired":
    "One sentence on what your body is doing, and the one thing that helps. This morning, that’s twenty minutes of daylight.",
  "02-last-safe-coffee":
    "Worked out from your bedtime and how fast you clear caffeine. Log a cup and the time moves.",
  "03-learns-your-dip":
    "Tap when you crash. After about ten days ARC plans around the dip it measured, not the one you guessed.",
  "04-see-it-working":
    "Crashes counted week by week, and five-day experiments that say so plainly when something made no difference.",
  "05-home-screen":
    "Widgets that change with your phase: the sentence, the one thing to do, and your coffee cutoff.",
  "06-your-day":
    "Everything you logged, in order. Fix a time or add what you missed, and the rest of ARC updates.",
};

/* A link under a moment, where the page has more on it. */
const MORE = {
  "02-last-safe-coffee": { href: "#cutoff", text: "Try it with your bedtime" },
};

for (const m of MOMENTS) {
  const f = frameById[m.id];
  if (!f) fail(`frames.js has no frame "${m.id}"`);
  m.frame = f;
  m.phase = f.phase;
  m.label = G.S("today.phaseLabel." + f.phase);
  m.time = G.clockText(m.at);
  m.screen = f.screen();
  m.pop = f.pops[0] ? f.pops[0].html() : "";
  const shown = (m.screen.match(/class="status">\s*<span>([^<]+)<\/span>/) || [])[1];
  if (shown !== G.statusTime(m.at)) {
    fail(`${m.id}: the page says ${G.statusTime(m.at)} but the phone's status bar says ${shown}`);
  }
}
const IDENTITY = G.llIdentity();

/* The winter morning: the frame, and the facts the section states in words. */
const WFRAME = G.winterFrame(WINTER);
const WINTER_MOMENT = {
  frame: WFRAME, phase: WFRAME.phase, time: G.clockText(WINTER.now),
  screen: WFRAME.screen(), pop: WFRAME.pops[0] ? WFRAME.pops[0].html() : "",
};
{
  const shown = (WINTER_MOMENT.screen.match(/class="status">\s*<span>([^<]+)<\/span>/) || [])[1];
  if (shown !== G.statusTime(WINTER.now)) fail(`winter: the phone's status bar says ${shown}, not ${G.statusTime(WINTER.now)}`);
}
if (G.MISSES.length) fail("missing strings: " + [...new Set(G.MISSES)].join(", "));

/* ── facts the app states ────────────────────────────────────────────────── */

/*
 * Each type's sharpest hours, as the reveal works them out: the app's own
 * protocol for a typical wake time inside that type's rule (below). The Bear's
 * is the 7:00 Bear the screens show, and must match it.
 */
const PLAN = require(path.join(ROOT, "reels", "engine")).loadPlan();
const TYPE_WAKE = { lion: 5 * 60 + 30, bear: 7 * 60, wolf: 9 * 60 + 30, dolphin: 7 * 60 };
const SHARPEST = Object.fromEntries(Object.entries(TYPE_WAKE).map(([t, w]) => {
  const hhmm = `${String(Math.floor(w / 60)).padStart(2, "0")}:${String(w % 60).padStart(2, "0")}`;
  const p = PLAN.protocol.computeProtocol(hhmm, t, null);
  return [t, [p.peakStart.h * 60 + p.peakStart.m, p.peakEnd.h * 60 + p.peakEnd.m]];
}));
if (SHARPEST.bear[0] !== DAYFACTS.identity.peakStart || SHARPEST.bear[1] !== DAYFACTS.identity.peakEnd) {
  fail("the Bear's sharpest hours no longer match the reveal the screens show");
}

/*
 * How onboarding assigns the type — `Calculating` in steps.tsx. Read rather than
 * restated, so a moved boundary changes the sentence on the card.
 */
const steps = fs.readFileSync(path.join(ROOT, "components/onboarding/steps.tsx"), "utf8");
const byWake = [...steps.matchAll(/\{\s*max:\s*([\d\s*+]+),\s*type:\s*"(\w+)"\s*\}/g)].map(
  (m) => ({ max: vm.runInNewContext(m[1]), type: m[2] }),
);
if (byWake.length !== 3 || !/sleepQuality === "poor"\)?\s*(\?|return)\s*"dolphin"/.test(steps)) {
  fail("steps.tsx: the chronotype rule changed shape; update the card sentences here");
}

/* The paywall's fallback prices — the numbers check-logic keeps in step. */
const paywall = fs.readFileSync(path.join(ROOT, "components/onboarding/Paywall.tsx"), "utf8");
const price = (plan) => {
  const m = paywall.match(new RegExp(plan + ':\\s*"\\$([0-9]+\\.[0-9]{2})"'));
  if (!m) fail(`Paywall.tsx: no fallback price for ${plan}`);
  return Number(m[1]);
};
const PRICES = { weekly: price("weekly"), annual: price("annual") };
const money = (n) => "$" + n.toFixed(2);
/* The paywall's own arithmetic, so "Save X%" here is the badge there. */
const savePct = Math.round(
  ((PRICES.weekly * 52 - PRICES.annual) / (PRICES.weekly * 52)) * 100,
);

/* ── the cutoff engine, compiled from the app ────────────────────────────── */

function compileEngine() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "arc-web-"));
  try {
    execFileSync(
      process.execPath,
      [
        path.join(ROOT, "node_modules", "typescript", "lib", "tsc.js"),
        "lib/caffeine.ts",
        "lib/cutoff.ts",
        "--outDir", tmp,
        "--module", "commonjs",
        "--target", "es2019",
        "--skipLibCheck",
        "--moduleResolution", "node",
        // See check-logic.js: TS 6 refuses listed files beside a tsconfig.
        "--ignoreConfig",
      ],
      { cwd: ROOT, stdio: "pipe" },
    );
  } catch {
    // The `@/` alias is unresolved without the project config, so tsc reports
    // TS2307 and still emits. A missing file below is the real failure.
  }
  const mod = (name) => {
    const p = path.join(tmp, name + ".js");
    if (!fs.existsSync(p)) fail(`tsc did not emit ${name}.js`);
    return fs.readFileSync(p, "utf8").replace(/"@\/lib\/([\w-]+)"/g, '"./$1"');
  };
  const code = `(function () {
  var defs = {
    "./caffeine": function (exports, require) {\n${mod("caffeine")}\n},
    "./cutoff": function (exports, require) {\n${mod("cutoff")}\n}
  }, cache = {};
  function req(n) { if (!cache[n]) { var e = {}; cache[n] = e; defs[n](e, req); } return cache[n]; }
  return { cutoff: req("./cutoff"), caffeine: req("./caffeine") };
})()`;
  fs.rmSync(tmp, { recursive: true, force: true });
  return code;
}
const ENGINE = compileEngine();

/* The engine has to run, and give the answer check-logic pins for the app. */
const engine = vm.runInNewContext(ENGINE);
const probe = engine.cutoff.computeCutoff({
  bedtime: "23:00", sensitivity: "normal", entries: [], nextDoseMg: 95,
  now: new Date(2026, 9, 27, 12, 0),
});
if (probe.exhausted || probe.minutes < 12 * 60 || probe.minutes > 20 * 60) {
  fail("the compiled cutoff engine gave an implausible answer: " + JSON.stringify(probe));
}

/* ── the phone CSS, from the generator's stylesheet ─────────────────────── */

const genHtml = fs.readFileSync(path.join(GEN, "index.html"), "utf8");
const genStyle = genHtml.slice(genHtml.indexOf("<style>") + 7, genHtml.indexOf("</style>"));
function cssBetween(from, to) {
  const a = genStyle.indexOf(from);
  const b = to ? genStyle.indexOf(to, a + from.length) : genStyle.length;
  if (a < 0 || b < 0) fail(`generator CSS: cannot find "${from}"`);
  return genStyle.slice(a, b);
}

/* ── assets ──────────────────────────────────────────────────────────────── */

async function dataUri(file, size, format = "webp") {
  let img = sharp(file).resize(size, size, { fit: "inside", withoutEnlargement: true });
  img = format === "png" ? img.png({ compressionLevel: 9 }) : img.webp({ quality: 84 });
  const buf = await img.toBuffer();
  return `data:image/${format};base64,${buf.toString("base64")}`;
}

async function main() {
  const ICON = await dataUri(path.join(ROOT, "assets/images/icon-dark.png"), 128);
  const GRAIN = await dataUri(path.join(ROOT, "assets/grain.png"), 128, "png");

  /* The redesigned screens draw everything inline; an image path left in one is a screen the page cannot show. */
  const withAssets = (html) => {
    if (/src="assets\//.test(html)) fail("a screen refers to an image under assets/, which the page does not ship");
    return html;
  };

  /*
   * The device (frame, screen, island, status bar), the pop-out container, and
   * the redesigned screens' own section. The 2.0.2 screens' CSS between them
   * is for the reels and is left out. The Ionicons face is dropped: the icons
   * are inline SVG here (see ART.ion above).
   */
  const llAt = genStyle.lastIndexOf("/*", genStyle.indexOf("2.0.3 — the redesigned screens"));
  if (llAt < 0) fail("generator CSS: cannot find the 2.0.3 screens section");
  const PHONE_CSS = (cssBetween("/* ── device ──", "/* ── app UI") +
    ".pop{position:absolute;z-index:5;container-type:inline-size;--pt:345;}\n" + genStyle.slice(llAt))
    .replace(/@font-face\{\s*font-family:"Ionicons";[^}]*\}/, "")
    .replace(/url\("\.\.\/\.\.\/assets\/grain\.png"\)/g, `url("${GRAIN}")`);
  if (/\.\.\/\.\.\//.test(PHONE_CSS)) fail("generator CSS: a relative url() is left in the phone CSS");

  /* ── markup ── */

  const phone = (screen) => `<div class="phone">${withAssets(screen)}</div>`;

  /*
   * A frame's pop-out and 3D object, moved from frame coordinates to the phone's.
   * In a frame the phone is 76cqw wide and its left edge sits at 12 + dx; the
   * same offsets as a share of the phone keep each piece where the store shows it.
   */
  const rel = (f, x) => ((x - (12 + f.phone.dx)) / 76) * 100;
  const pct = (n) => n.toFixed(1) + "%";

  /*
   * One page holds several copies of a screen (the hero has every phase's), and
   * a screen's SVG gradients are found by id. Suffixing the ids per copy keeps
   * each `url(#…)` pointing at its own gradient, not one in a hidden copy.
   */
  const ownIds = (html, tag) => {
    const ids = [...html.matchAll(/\sid="([\w-]+)"/g)].map((x) => x[1]);
    return ids.reduce((h, id) => h
      .replace(new RegExp(`(\\sid=")${id}(")`, "g"), `$1${id}-${tag}$2`)
      .replace(new RegExp(`url\\(#${id}\\)`, "g"), `url(#${id}-${tag})`), html);
  };

  function device(m, { decor = true, tag = "" } = {}) {
    const f = m.frame;
    const p = f.pops[0];
    /*
     * A pop-out with an anchor is centred on that element of its phone by the
     * store's fit pass; the page script does the same once the phone has laid
     * out, so `top` here is only where it starts.
     */
    const anchor = p && p.anchor ? ` data-anchor="${esc(p.anchor)}" data-nudge="${p.nudge || 0}"` : "";
    const pop = decor && p
      ? `<div class="pop"${anchor} style="left:${pct(rel(f, p.x))};top:${pct(p.y * 100)};width:${pct(Math.min(108, (p.w / 76) * 100))};--rot:${p.rot}deg">${withAssets(m.pop)}</div>`
      : "";
    const crop = f.file === "05-home-screen" ? " is-cropped" : "";
    const html = `<div class="device${crop}" style="--tilt:${f.phone.rot}deg">${phone(m.screen)}${pop}</div>`;
    return tag ? ownIds(html, tag) : html;
  }

  const capHtml = (cap) => cap.replace(/<br>/g, " ").replace(/<\/?em>/g, "");

  /*
   * The day is one story: the steps scroll on the left while one phone stays
   * pinned on the right and changes screen with them (the page script picks
   * the step in the middle of the screen). Steps and phones share one grid so
   * that on a phone each screen simply follows its step: --rd is a step's row
   * on a desktop, --rm its row when everything is one column. data-zen/hor are
   * the moment's sky, which the section's background blends between.
   */
  const story = (withPhones) => {
    const items = MOMENTS.map((m, i) => {
      const sky = G.SKY[i];
      if (!sky || !LINE[m.id]) fail(`${m.id}: no sky or no line for the story`);
      const more = MORE[m.id]
        ? `<a class="more" href="${MORE[m.id].href}">${MORE[m.id].text} <span aria-hidden="true">↓</span></a>`
        : "";
      const step = `
      <article class="step${i === 0 ? " is-on" : ""}" data-i="${i}" data-zen="${sky.zen}" data-hor="${sky.hor}" style="--rd:${i + 1};--rm:${2 * i + 1}">
        <p class="step-when"><time>${esc(m.time)}</time><span>${esc(m.label)}</span></p>
        <h3>${capHtml(m.frame.cap)}</h3>
        <p class="step-line">${esc(LINE[m.id])}</p>
        ${more}
      </article>`;
      const phone = `
      <figure class="story-phone${i === 0 ? " is-on" : ""}" data-i="${i}" style="--rm:${2 * i + 2}" role="img" aria-label="${esc(`ARC at ${m.time}: ${m.label}`)}">${withPhones ? device(m, { tag: m.id.slice(0, 2) }) : ""}</figure>`;
      return step + phone;
    }).join("");
    return `<div class="wrap story" style="--rows:${MOMENTS.length}">${items}\n  </div>`;
  };
  const DAY_HTML = story(true);
  /* The same story with the phones left out — the page's own markup, for the class check. */
  const DAY_OUTER = story(false);

  /*
   * The hero holds every phase's phone and caption, and CSS shows the one for the
   * root's `data-phase`. The site's layout sets that before first paint from the
   * visitor's clock, so the right phone is the first one drawn: nothing swaps.
   */
  const STORE_MOMENTS = MOMENTS.filter((m) => m.id !== "06-your-day");
  /* Today itself at each phase, whatever the day's story shows for that moment: the hero's claim is that this screen follows your hour. */
  const HERO_FACTS = { rise: DAYFACTS.rise, peak: DAYFACTS.peak, dip: DAYFACTS.dip, evening: DAYFACTS.evening, windDown: DAYFACTS.wind };
  const HERO_SLOTS = [
    ...Object.entries(HERO_FACTS).map(([phase, F]) => {
      if (F.phase !== phase) fail(`day.js: the ${phase} moment is in ${F.phase}`);
      return { phase, screen: G.llToday(F), cap: `${G.S("today.phaseLabel." + phase)} · ${G.clockText(F.now)}` };
    }),
    { phase: "night", screen: IDENTITY, cap: G.S("today.phaseLabel.night") },
  ];
  const HERO_PHONE = `<div class="device" style="--tilt:-3deg">` +
    HERO_SLOTS.map((s) => ownIds(`<div class="phone hero-phone-slot" data-hero-phase="${s.phase}">${withAssets(s.screen)}</div>`, "hero-" + s.phase)).join("\n") +
    `</div>`;
  const HERO_CAPS = HERO_SLOTS.map((s) => `<span class="hero-cap-slot" data-hero-phase="${s.phase}">${esc(s.cap)}</span>`).join("");
  const CHRONO_PHONE = ownIds(`<div class="device" data-moment="night" style="--tilt:3deg">${phone(IDENTITY)}</div>`, "chrono");

  /* ── the film and the closing band: the store's app preview and header, cut for the web ── */

  /*
   * `app-preview.js --web` and `creative-motion.js --web` write these from the
   * same frames as the App Store's files (see scripts/landing/README.md). The film's
   * chapters are its title cards, timed by the renderer.
   */
  for (const f of ["arc-day.mp4", "arc-day.webp", "arc-day.json", "arc-header.mp4", "arc-header.webp"]) {
    if (!fs.existsSync(path.join(MEDIA, f))) {
      fail(`scripts/landing/dist/media/${f} is missing. In the app repo run\n` +
        `    node appstore/generator/app-preview.js --web="${MEDIA}"\n` +
        `    node appstore/generator/creative-motion.js --web="${MEDIA}"`);
    }
  }
  const FILM = JSON.parse(fs.readFileSync(path.join(MEDIA, "arc-day.json"), "utf8"));
  if (FILM.chapters.length !== STORE_MOMENTS.length + 1) fail(`arc-day.json: ${FILM.chapters.length} chapters, expected one per store frame`);
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const FILM_CHAPTERS = FILM.chapters.map((c, i) => {
    const end = i + 1 < FILM.chapters.length ? FILM.chapters[i + 1].start : FILM.duration;
    return `<li><button class="chapter" type="button" data-start="${c.start}" data-end="${end}">` +
      `<span class="chapter-at">${mmss(c.start)}</span><span class="chapter-title">${esc(c.title)}</span>` +
      `<span class="chapter-bar" aria-hidden="true"><span></span></span></button></li>`;
  }).join("");
  const FILM_LABEL = "ARC's app preview: one day with the app, in " + Math.round(FILM.duration) + " seconds";
  const FILM_PHONE = `<div class="device film-device" style="--tilt:0deg"><div class="phone">` +
    `<video class="film-video" muted playsinline preload="none" width="${FILM.width}" height="${FILM.height}" poster="{{MEDIA}}/arc-day.webp" aria-label="${esc(FILM_LABEL)}">` +
    `<source src="{{MEDIA}}/arc-day.mp4" type="video/mp4"></video></div></div>`;
  const MEDIA_FILES = ["arc-day.mp4", "arc-day.webp", "arc-header.mp4", "arc-header.webp"];

  /* ── Ask ARC: the sheet over Today at 7:40, answered by the app's own logic (src/ask.js) ── */

  const ASK_SRC = fs.readFileSync(path.join(__dirname, "src", "ask.js"), "utf8");
  const ASK_ACTION = DAYFACTS.rise.action;
  const flat = (o, pre = "", out = {}) => {
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === "string") out[pre + k] = v;
      else if (v && typeof v === "object") flat(v, pre + k + ".", out);
    }
    return out;
  };
  const ALL = flat(STRINGS);
  const ASK_T = Object.fromEntries(Object.entries(ALL).filter(([k]) =>
    k.startsWith("today.ask.") || k.startsWith("duration.") ||
    k === `today.why.${ASK_ACTION}` || k === `today.action.${ASK_ACTION}.title`));
  const makeAsk = vm.runInNewContext(ASK_SRC + "\n;makeAsk");
  const ASK = makeAsk(engine, ASK_T, G.clockText);
  const ASK_NOW = DAYFACTS.rise.now;
  const askInput = { bed: "23:00", sens: "normal", dose: 95, now: new Date(2025, 9, 14, Math.floor(ASK_NOW / 60), ASK_NOW % 60), action: ASK_ACTION };
  const askFirst = ASK.answer("how", askInput);
  if (!askFirst[0].includes(G.clockText(DAYFACTS.rise.cutMin))) {
    fail("Ask ARC's first answer no longer gives the cutoff the Today behind it shows");
  }
  const ASK_PHONE = ownIds(`<div class="device ask-device" style="--tilt:-2deg">${phone(G.llAsk(DAYFACTS.rise, {
    turns: [{ q: ASK.question("how", askInput), a: askFirst }],
    next: ASK.offered(["how"]).map((id) => ASK.question(id, askInput)),
  }))}</div>`, "ask");

  /* ── winter ── */

  /*
   * The In-App Event this section leads with, as submitted in App Store Connect.
   * Its line goes after `until`; the section itself shows in the dark-morning
   * months, `season`, wherever the page is read.
   */
  const WINTER_EVENT = { name: "Winter Light Window", from: "21 Dec", to: "21 Jan", until: "2027-01-21" };
  const WINTER_SEASON = "11-01..02-28";
  const [wy, wm, wd] = WINTER.date;
  const wDate = new Date(wy, wm - 1, wd).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  if (WINTER.hero.at !== WINTER.windowStart || WINTER.hero.reason !== "sunrise") {
    fail("winter: the light ask no longer sits at sunrise; the section's facts would be wrong");
  }
  const WINTER_PHONE = device(WINTER_MOMENT, { tag: "winter" });
  const WINTER_KICKER =
    `<span data-until="${WINTER_EVENT.until}">${esc(WINTER_EVENT.name)} · ${esc(WINTER_EVENT.from)} – ${esc(WINTER_EVENT.to)}</span>` +
    `<span data-after="${WINTER_EVENT.until}" hidden>Dark mornings</span>`;

  /* "9 AM", or "9:30 AM" off the hour: the reveal's way of writing its hours. */
  const hour = (min) => {
    const m = ((min % 1440) + 1440) % 1440, hh = Math.floor(m / 60), mm = m % 60;
    return `${hh % 12 || 12}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${hh < 12 ? "AM" : "PM"}`;
  };
  const clockOf = (min) => G.clockText(min);
  const RULE = {
    lion: `Usually up by ${clockOf(byWake[0].max)}`,
    bear: `Usually up between ${clockOf(byWake[0].max)} and ${clockOf(byWake[1].max)}`,
    wolf: `Usually up after ${clockOf(byWake[1].max)}`,
    dolphin: "Sleeps lightly, whatever time they wake",
  };
  /* The typical wake each card's hours are for must sit inside that type's rule. */
  if (!(TYPE_WAKE.lion <= byWake[0].max && TYPE_WAKE.bear > byWake[0].max && TYPE_WAKE.bear <= byWake[1].max && TYPE_WAKE.wolf > byWake[1].max)) {
    fail("a card's typical wake time no longer fits its type's rule in steps.tsx");
  }
  const CHRONO_HTML = ["lion", "bear", "wolf", "dolphin"].map((t) => {
    const P = tokens.chronotype[t];
    const [from, to] = SHARPEST[t];
    const name = G.S(`onboarding.identity.types.${t}.name`);
    return `
      <article class="chrono" style="--c-acc:${P.accent};--c-0:${P.stops[0]};--c-1:${P.stops[1]};--c-2:${P.stops[2]}">
        <div class="chrono-top">
          <div class="chrono-ani" aria-hidden="true">${ART.animal[t].awake || fail(`ART has no ${t}`)}</div>
          <div><h3>${esc(name)}</h3><p class="chrono-tag">${esc(G.S(`onboarding.identity.types.${t}.tagline`))}</p></div>
        </div>
        <dl>
          <div><dt>Up at</dt><dd>${clockOf(TYPE_WAKE[t])}</dd></div>
          <div><dt>${esc(G.S("onboarding.identity.sharpest"))}</dt><dd>${hour(from)}–${hour(to)}</dd></div>
        </dl>
        <p class="chrono-blurb">${esc(G.S(`onboarding.identity.types.${t}.blurb`))}</p>
        <a href="${SITE}/chronotype/${t}">The ${esc(name)} schedule <span aria-hidden="true">→</span></a>
      </article>`;
  }).join("");

  const DRINKS = ["espresso", "drip_coffee", "double_espresso", "cold_brew", "matcha", "black_tea", "energy_drink"];

  const PAGE = {
    sky: G.SKY,
    moments: [
      ...STORE_MOMENTS.map((m) => ({ phase: m.phase, label: m.label, time: m.time })),
      { phase: "night", label: G.S("today.phaseLabel.night"), time: "" },
    ],
    accents: Object.fromEntries(Object.entries(G.PHASE).map(([k, v]) => [k, v.accent])),
    drinks: DRINKS.map((id) => ({
      id,
      name: G.S(`caffeineSheet.drinks.${id}`),
      mg: engine.caffeine.CAFFEINE_SOURCES[id].mg,
    })),
    halfLife: engine.caffeine.CAFFEINE_HALF_LIFE,
    ask: { T: ASK_T, action: ASK_ACTION, now: ASK_NOW },
    targetMg: engine.cutoff.TARGET_AT_BED_MG,
  };
  if (G.MISSES.length) fail("missing strings: " + [...new Set(G.MISSES)].join(", "));

  /* The calculator's first answer, so the page is right before any script runs. */
  const DEFAULT_DRINK = PAGE.drinks.find((d) => d.id === "drip_coffee");
  const DRINKS_HTML = PAGE.drinks
    .map((d) => `<option value="${d.id}"${d === DEFAULT_DRINK ? " selected" : ""}>${esc(d.name)} · ${d.mg} mg</option>`)
    .join("");
  const [cutTime, cutSuffix] = G.clockText(probe.minutes).split(" ");

  /* ── fill the template ── */

  // The file's own header describes the placeholder syntax; it is not page.
  const raw = fs.readFileSync(path.join(__dirname, "src", "page.html"), "utf8");
  const template = raw.slice(raw.indexOf("<!--HEAD-->"));

  /*
   * The page's classes and the app screens' classes share one stylesheet.
   *
   * The first build named the day's scenes `.moment`, which the screens use for
   * the full-screen moment sheet — `position:absolute; inset:0` — and all five
   * scenes landed on top of the hero. So: every class the page's own markup uses
   * must be styled by the page, and none of them may be one the screens style.
   * `.phone`, `.screen` and `.pop` are restyled on purpose, scoped under `.device`.
   */
  const classSet = (css) => new Set([...css.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]));
  const pageCss = template.slice(template.indexOf("<style>"), template.indexOf("{{PHONE_CSS}}"));
  const ours = classSet(pageCss);
  const theirs = classSet(PHONE_CSS);
  const RESTYLED = new Set(["phone", "screen", "pop"]);
  const clash = [...ours].filter((c) => theirs.has(c) && !RESTYLED.has(c));
  const markup = template.replace(/<style>[\s\S]*?<\/style>/, "") + DAY_OUTER + CHRONO_HTML +
    FILM_CHAPTERS + WINTER_KICKER + HERO_CAPS + `<div class="hero-phone-slot">`;
  const used = new Set(
    [...markup.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)).filter(Boolean),
  );
  const unstyled = [...used].filter((c) => !ours.has(c));
  if (clash.length) fail("page classes also styled by the app screens: " + clash.join(", "));
  if (unstyled.length) fail("page markup uses classes the page never styles: " + unstyled.join(", "));
  const fills = {
    PHONE_CSS,
    ENGINE,
    /* The Ask strings hold i18next's {{tokens}}; escaped, so they are not taken for the page's placeholders. */
    PAGE_DATA: JSON.stringify(PAGE).replace(/\{\{/g, "\\u007b\\u007b"),
    ASK_JS: ASK_SRC.trim(),
    FILM_SECS: String(Math.round(FILM.duration)),
    ICON,
    GRAIN,
    CHRONO_SUB: esc(frameById["06-your-chronotype"].sub),
    CUT_TIME: cutTime,
    CUT_SUFFIX: cutSuffix || "",
    CUT_LINE: esc(
      `A ${DEFAULT_DRINK.name.toLowerCase()} (${DEFAULT_DRINK.mg} mg) then leaves ` +
        `${engine.cutoff.TARGET_AT_BED_MG} mg or less in you at bedtime, ${G.clockText(23 * 60)}.`,
    ),
    SITE,
    APP_STORE_URL,
    APP_STORE_ID,
    PRICE_WEEKLY: money(PRICES.weekly),
    PRICE_ANNUAL: money(PRICES.annual),
    PRICE_ANNUAL_WEEK: money(PRICES.annual / 52),
    SAVE_PCT: String(savePct),
    TARGET_MG: String(engine.cutoff.TARGET_AT_BED_MG),
    ORIGIN,
    WINTER_SEASON,
    W_PLACE: esc(WINTER.place),
    W_DATE: esc(wDate),
    W_WAKE: G.clockText(WINTER.wake),
    W_SUNRISE: G.clockText(WINTER.sunrise),
    W_OPENS: G.clockText(WINTER.windowStart),
    W_NOW: G.clockText(WINTER.now),
    W_SENTENCE: esc(G.S("today.sentence." + WINTER.sentenceKey, { until: G.dur(WINTER.wait) })),
    W_PHONE_LABEL: esc(`ARC at ${G.clockText(WINTER.now)} on ${wDate} in ${WINTER.place}, before sunrise`),
  };
  /* Functions, not strings, as replacements: generated markup may hold a "$". */
  let page = template
    .replace(/<!--@HERO_PHONE-->/, () => HERO_PHONE)
    .replace(/<!--@HERO_CAPS-->/, () => HERO_CAPS)
    .replace(/<!--@FILM_PHONE-->/, () => FILM_PHONE)
    .replace(/<!--@FILM_CHAPTERS-->/, () => FILM_CHAPTERS)
    .replace(/<!--@ASK_PHONE-->/, () => ASK_PHONE)
    .replace(/<!--@WINTER_PHONE-->/, () => WINTER_PHONE)
    .replace(/<!--@WINTER_KICKER-->/, () => WINTER_KICKER)
    .replace(/<!--@DAY-->/, () => DAY_HTML)
    .replace(/<!--@CHRONO_PHONE-->/, () => CHRONO_PHONE)
    .replace(/<!--@CHRONO-->/, () => CHRONO_HTML)
    .replace(/<!--@DRINKS-->/, () => DRINKS_HTML)
    .replace(/\{\{S:([\w.]+)\}\}/g, (m, key) => esc(G.S(key)))
    .replace(/\{\{(\w+)\}\}/g, (m, k) => (k in fills ? fills[k] : m));

  if (G.MISSES.length) fail("missing strings: " + [...new Set(G.MISSES)].join(", "));
  /* {{MEDIA}} is filled per output below: relative in dist/, from the site root on the site. */
  const left = page.replace(/\{\{MEDIA\}\}/g, "").match(/\{\{\w[\w:.]*\}\}|<!--@\w+-->/g);
  if (left) fail("unfilled placeholders: " + [...new Set(left)].join(", "));
  if (/‹[\w.]+›/.test(page)) fail("a screen rendered a missing-string marker");

  /*
   * Two outputs from one page. `index.html` is the document arcapp.sbs serves.
   * `preview.html` is the same page without the document shell or the head
   * meta, for hosts that supply their own shell.
   */
  const pick = (name) => {
    const m = page.match(new RegExp(`<!--${name}-->([\\s\\S]*?)<!--/${name}-->`));
    if (!m) fail(`page.html: no <!--${name}--> section`);
    return m[1].trim();
  };
  const head = pick("HEAD"), top = pick("TOP"), body = pick("BODY"), preview = pick("PREVIEW");

  /*
   * The body is the page's markup, then its one script. On the site they become
   * separate modules (the markup is rendered, the script runs on mount), and
   * the markup sits inside `.landing-page`, which carries the page's ground,
   * colour and type — so the preview wraps it the same way.
   */
  const scriptAt = body.lastIndexOf("<script>");
  if (scriptAt < 0 || !body.trimEnd().endsWith("</script>")) fail("page.html: the body must end with its script");
  const markupHtml = body.slice(0, scriptAt).trim();
  const scriptJs = body.slice(scriptAt + "<script>".length, body.trimEnd().length - "</script>".length).trim();
  const media = (html, base) => html.replace(/\{\{MEDIA\}\}/g, base);
  const pageBody = (base) => `<div class="landing-page">\n${media(markupHtml, base)}\n</div>\n<script>\n${scriptJs}\n</script>`;

  fs.mkdirSync(OUT, { recursive: true });
  const indexHtml =
    `<!doctype html>\n<html lang="${LANG}">\n<head>\n<meta charset="utf-8">\n` +
    `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n` +
    `${head}\n${top.replace("<!--PREVIEW_META-->", "")}\n</head>\n<body style="margin:0">\n${pageBody("media")}\n</body>\n</html>\n`;
  fs.writeFileSync(path.join(OUT, "index.html"), indexHtml);
  fs.writeFileSync(path.join(OUT, "preview.html"), `${top.replace("<!--PREVIEW_META-->", preview)}\n${pageBody("media")}\n`);

  const style = (top.match(/<style>([\s\S]*?)<\/style>/) || [])[1];
  if (!style) fail("page.html: no <style> in the TOP section");
  const SITE_FILES = {
    html: markupHtml, css: style.trim(), js: scriptJs, media: (html) => media(html, "/media"),
    files: MEDIA_FILES,
  };

  /* Icons the head refers to. */
  const icon = path.join(ROOT, "assets/images/icon-dark.png");
  await sharp(icon).resize(180, 180).png().toFile(path.join(OUT, "apple-touch-icon.png"));
  await sharp(icon).resize(32, 32).png().toFile(path.join(OUT, "favicon-32.png"));
  await sharp(icon).resize(512, 512).png().toFile(path.join(OUT, "icon-512.png"));

  const kb = (f) => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + " KB";
  console.log(`\n  scripts/landing/dist/index.html    ${kb("index.html")}`);
  console.log(`  scripts/landing/dist/preview.html  ${kb("preview.html")}`);
  console.log(`  ${MOMENTS.length} moments and the winter morning, all status-bar times match the page`);
  console.log(`  the film (${FILM.duration.toFixed(1)}s, ${FILM.chapters.length} chapters) and the closing band from scripts/landing/dist/media\n`);

  await shoot(CHECK);
  if (SITE_REPO) writeSite(SITE_REPO, SITE_FILES);
}

/*
 * The Next.js site renders the page as three modules: the markup, its
 * stylesheet, and the script it runs on mount. They are written here, whole,
 * every build — the site keeps no hand edits to them, so a change to the page
 * is a change to scripts/landing/src/page.html.
 *
 * What the site adds around them stays the site's: metadata and JSON-LD in
 * app/page.tsx, the App Store links and QR modal in LandingInteractive.tsx, and
 * the pre-paint script in app/layout.tsx that sets the sky and `data-phase`
 * before the first frame.
 */
function writeSite(repo, F) {
  const root = path.resolve(repo);
  const need = ["app/page.tsx", "components/landing/LandingInteractive.tsx", "app/layout.tsx"];
  for (const f of need) if (!fs.existsSync(path.join(root, f))) fail(`${root} has no ${f}; is scripts/landing still inside the website repo?`);
  const layout = fs.readFileSync(path.join(root, "app/layout.tsx"), "utf8");
  if (!/setAttribute\("data-phase"/.test(layout)) fail("app/layout.tsx no longer sets data-phase before paint; the hero would show no phone");

  const banner = (c) => `${c} Generated by scripts/landing/build.js (from scripts/landing/src/page.html and the app repo). Do not edit: npm run landing. */`;
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
    console.log(`  → ${rel}  ${(Buffer.byteLength(text) / 1024).toFixed(0)} KB`);
  };

  write("components/landing/landing-html.ts",
    `${banner("/*")}\nexport const LANDING_HTML = ${JSON.stringify(F.media(F.html))};\n`);
  write("app/landing.css", `${banner("/*")}\n${F.css}\n`);

  /* The page's script is one IIFE; on the site it is a function the client component calls. */
  const m = F.js.match(/^\(function \(\) \{\s*"use strict";([\s\S]*)\}\)\(\);?$/);
  if (!m) fail("page.html: the script must be one `(function () { \"use strict\"; … })();`");
  /* eslint-disable comes first: it only covers what follows it, @ts-nocheck included. */
  write("components/landing/landing-engine.ts",
    `/* eslint-disable */\n// @ts-nocheck\n${banner("/*")}\n\n` +
    `export function initLanding() {\n  if (typeof window === "undefined" || typeof document === "undefined") return;\n` +
    `  try {\n  "use strict";${m[1]}\n  } catch (err) {\n    console.warn("Landing interactivity initialization error:", err);\n  }\n}\n`);

  /* The film, the closing band, and the social card. */
  const pub = path.join(root, "public");
  fs.mkdirSync(path.join(pub, "media"), { recursive: true });
  for (const f of F.files) fs.copyFileSync(path.join(MEDIA, f), path.join(pub, "media", f));
  console.log(`  → public/media/  ${F.files.join(", ")}`);
  fs.copyFileSync(path.join(OUT, "og.png"), path.join(pub, "og.png"));
  console.log("  → public/og.png\n");
}

/*
 * The social card, from the page itself, and — with --check — full-page shots
 * at a desktop and a phone width.
 */
async function shoot(full) {
  const puppeteer = appRequire("puppeteer");
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--font-render-hinting=none", "--force-color-profile=srgb"],
  });
  try {
    const page = await browser.newPage();
    const url = "file://" + path.join(OUT, "index.html").replace(/\\/g, "/");

    await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
    await page.goto(url + "?at=10:20", { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    await new Promise((r) => setTimeout(r, 1900));
    await page.screenshot({ path: path.join(OUT, "og.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });

    if (full) {
      for (const [name, width, dsf] of [["desktop", 1440, 1], ["phone", 390, 2]]) {
        await page.setViewport({ width, height: 900, deviceScaleFactor: dsf });
        await page.goto(url + "?at=15:20", { waitUntil: "networkidle0" });
        await page.evaluate(() => document.fonts.ready);
        await new Promise((r) => setTimeout(r, 1600));
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        if (overflow > 0) console.log(`  ! ${name}: the page scrolls sideways by ${overflow}px`);
        await page.screenshot({ path: path.join(OUT, `check-${name}.png`), fullPage: true });
        console.log(`  scripts/landing/dist/check-${name}.png`);
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => fail(e.stack || String(e)));
