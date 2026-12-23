#!/usr/bin/env node
/**
 * Exports what the arccircadian.com home page shows of the app, from the app itself.
 *
 *   npm run landing                → writes components/landing/generated/ and public/media/
 *   npm run landing:shots          → also the social card and full-page shots, from a
 *                                    running site (default http://localhost:3000)
 *
 * The page is React: components/landing/*.tsx, styled by app/landing.css and the
 * site's shared app/site.css. This build writes only what the app states, into
 * components/landing/generated/
 * (see scripts/landing/README.md). It reads the app repo (ARC_APP, default
 * D:/apps/chrono next to this one): the App Store generator's screens, the
 * locales, the engine.
 *
 * ## Why a build, not a hand-written copy
 *
 * The site that was live said "Afternoon dip" after the app said "Energy dip",
 * and "50% of people are Bears" beside an app that says 55. Every one of those
 * is a second copy of something the app already states, edited in one place
 * and not the other. So nothing the app states is written in the page:
 *
 * - **Phones** are the App Store generator's own screen functions, run against
 *   the locale files: the same screens as the store screenshots, as React trees.
 * - **App copy** (phase labels, the cutoff label, chronotype names and blurbs,
 *   the caffeine questions, drink names) is read through `S()`, and a missing
 *   key fails the build.
 * - **The calculator** is `lib/cutoff.ts` and `lib/caffeine.ts`, compiled, so it
 *   gives the answer the app gives.
 * - **Chronotype facts and palettes** come from `steps.tsx`, `lib/protocol.ts`
 *   and `tokens.js`.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");
const { createRequire } = require("module");
const { toTree } = require("./screen-tree");

/* The app repo, whose generator, locales and engine the page is built from. */
const ROOT = path.resolve(process.env.ARC_APP || path.join(__dirname, "..", "..", "..", "..", "apps", "chrono"));
if (!fs.existsSync(path.join(ROOT, "appstore", "generator", "frames.js"))) {
  console.error(`\n  ✗ ${ROOT} is not the ARC app repo; set ARC_APP to it\n`);
  process.exit(1);
}
/* Its tools too (sharp, puppeteer, typescript), the versions the generator runs with. */
const appRequire = createRequire(path.join(ROOT, "package.json"));
const sharp = appRequire("sharp");
/* This website repo, which the page lives in. */
const SITE = path.resolve(__dirname, "..", "..");
const GEN = path.join(ROOT, "appstore", "generator");
const LANDING = path.join(SITE, "components", "landing");
const OUT_GEN = path.join(LANDING, "generated");
const PUBLIC_MEDIA = path.join(SITE, "public", "media");
/* The film and the closing band, rendered by the app repo's generator (see README). */
const MEDIA = path.join(__dirname, "dist", "media");
const LANG = "en";
const shootArg = process.argv.find((a) => a === "--shoot" || a.startsWith("--shoot="));
const SHOOT_URL = shootArg ? (shootArg.split("=")[1] || "http://localhost:3000").replace(/\/$/, "") : "";

const fail = (msg) => {
  console.error(`\n  ✗ ${msg}\n`);
  process.exit(1);
};

/* ── strings, merged exactly as the store generator merges them ─────────── */

function buildStrings(lang) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "locales", lang, f), "utf8"));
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

const statusOf = (html) => (html.match(/class="status">\s*<span>([^<]+)<\/span>/) || [])[1];
for (const m of MOMENTS) {
  const f = frameById[m.id];
  if (!f) fail(`frames.js has no frame "${m.id}"`);
  m.frame = f;
  m.screen = f.screen();
  if (statusOf(m.screen) !== G.statusTime(m.at)) {
    fail(`${m.id}: the page says ${G.statusTime(m.at)} but the phone's status bar says ${statusOf(m.screen)}`);
  }
}
const WFRAME = G.winterFrame(WINTER);
const WSCREEN = WFRAME.screen();
if (statusOf(WSCREEN) !== G.statusTime(WINTER.now)) {
  fail(`winter: the phone's status bar says ${statusOf(WSCREEN)}, not ${G.statusTime(WINTER.now)}`);
}
const IDENTITY = G.llIdentity();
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
 * How onboarding assigns the type (`Calculating` in steps.tsx): each card's
 * typical wake time has to sit inside its type's rule.
 */
const steps = fs.readFileSync(path.join(ROOT, "components/onboarding/steps.tsx"), "utf8");
const byWake = [...steps.matchAll(/\{\s*max:\s*([\d\s*+]+),\s*type:\s*"(\w+)"\s*\}/g)].map(
  (m) => ({ max: vm.runInNewContext(m[1]), type: m[2] }),
);
if (byWake.length !== 3 || !/sleepQuality === "poor"\)?\s*(\?|return)\s*"dolphin"/.test(steps)) {
  fail("steps.tsx: the chronotype rule changed shape; check the cards' wake times here");
}
if (!(TYPE_WAKE.lion <= byWake[0].max && TYPE_WAKE.bear > byWake[0].max && TYPE_WAKE.bear <= byWake[1].max && TYPE_WAKE.wolf > byWake[1].max)) {
  fail("a card's typical wake time no longer fits its type's rule in steps.tsx");
}

/* ── the cutoff engine, compiled from the app ────────────────────────────── */

const tscJs = path.join(ROOT, "node_modules", "typescript", "lib", "tsc.js");
function compileEngine() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "arc-web-"));
  try {
    execFileSync(
      process.execPath,
      [tscJs, "lib/caffeine.ts", "lib/cutoff.ts", "--outDir", tmp, "--module", "commonjs", "--target", "es2019",
        "--skipLibCheck", "--moduleResolution", "node",
        // See check-logic.js: TS 6 refuses listed files beside a tsconfig.
        "--ignoreConfig"],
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
const ENGINE_SRC = compileEngine();

/* The engine has to run, and give the answer check-logic pins for the app. */
const engine = vm.runInNewContext(ENGINE_SRC);
const probe = engine.cutoff.computeCutoff({
  bedtime: "23:00", sensitivity: "normal", entries: [], nextDoseMg: 95, now: new Date(2026, 9, 27, 12, 0),
});
if (probe.exhausted || probe.minutes < 12 * 60 || probe.minutes > 20 * 60) {
  fail("the compiled cutoff engine gave an implausible answer: " + JSON.stringify(probe));
}

/* ── Ask ARC: the page's own logic (components/landing/ask.ts), run here on the app's strings ── */

const ts = appRequire("typescript");
const askTs = fs.readFileSync(path.join(LANDING, "ask.ts"), "utf8");
const askModule = { exports: {} };
vm.runInNewContext(
  ts.transpileModule(askTs, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText,
  { exports: askModule.exports, module: askModule },
);
const ASK_ACTION = DAYFACTS.rise.action;
const flat = (o, pre = "", out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === "string") out[pre + k] = v;
    else if (v && typeof v === "object") flat(v, pre + k + ".", out);
  }
  return out;
};
const ASK_T = Object.fromEntries(Object.entries(flat(STRINGS)).filter(([k]) =>
  k.startsWith("today.ask.") || k.startsWith("duration.") ||
  k === `today.why.${ASK_ACTION}` || k === `today.action.${ASK_ACTION}.title`));
/* The page renders the answers' one markup, <b>; anything else would show as text. */
for (const [k, v] of Object.entries(ASK_T)) {
  if (/<(?!\/?b>)/.test(v)) fail(`locale string ${k} has markup other than <b>, which the page shows as text`);
}
const ASK = askModule.exports.makeAsk(engine, ASK_T, G.clockText);
const ASK_NOW = DAYFACTS.rise.now;
const askInput = { bed: "23:00", sens: "normal", dose: 95, now: new Date(2026, 6, 15, Math.floor(ASK_NOW / 60), ASK_NOW % 60), action: ASK_ACTION };
const askFirst = ASK.answer("how", askInput);
if (!askFirst[0].includes(G.clockText(DAYFACTS.rise.cutMin))) {
  fail("Ask ARC's first answer no longer gives the cutoff the Today behind it shows");
}
const ASK_SCREEN = G.llAsk(DAYFACTS.rise, {
  turns: [{ q: ASK.question("how", askInput), a: askFirst }],
  next: ASK.offered(["how"]).map((id) => ASK.question(id, askInput)),
});
const askFg = (ASK_SCREEN.match(/class="ll-asheet"[^>]*data-fg="([^"]+)"/) || [])[1];
if (!askFg) fail("the Ask sheet has no data-fg; the page cannot colour its answers");
for (const cls of ["ll-athread", "ll-anext", "ll-achips", "ll-adone"]) {
  if (!ASK_SCREEN.includes(`class="${cls}"`)) fail(`the Ask sheet has no .${cls} for the page to bring to life`);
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
/*
 * The device (frame, screen, island, status bar), the pop-out container, and
 * the redesigned screens' own section. The 2.0.2 screens' CSS between them is
 * for the reels and is left out. The Ionicons face is dropped: the icons are
 * inline SVG here (see ART.ion above).
 */
const llAt = genStyle.lastIndexOf("/*", genStyle.indexOf("2.0.3 — the redesigned screens"));
if (llAt < 0) fail("generator CSS: cannot find the 2.0.3 screens section");
const PHONE_CSS = (cssBetween("/* ── device ──", "/* ── app UI") +
  ".pop{position:absolute;z-index:5;container-type:inline-size;--pt:345;}\n" + genStyle.slice(llAt))
  .replace(/@font-face\{\s*font-family:"Ionicons";[^}]*\}/, "")
  .replace(/url\("\.\.\/\.\.\/assets\/grain\.png"\)/g, 'url("/media/grain.png")');
if (/\.\.\/\.\.\//.test(PHONE_CSS)) fail("generator CSS: a relative url() is left in the phone CSS");

/* ── the screens, as React trees ─────────────────────────────────────────── */

/* The redesigned screens draw everything inline; an image path left in one is a screen the page cannot show. */
const noAssets = (html, where) => {
  if (/src="assets\//.test(html)) fail(`${where} refers to an image under assets/, which the page does not ship`);
  return html;
};

/*
 * One page holds several copies of some screens (the hero has every phase's
 * Today), and a screen's SVG gradients are found by id. Suffixing the ids per
 * copy keeps each `url(#…)` pointing at its own gradient, not one in a hidden copy.
 */
const ownIds = (htmls, tag) => {
  const ids = [...new Set(htmls.flatMap((h) => [...h.matchAll(/\sid="([\w-]+)"/g)].map((x) => x[1])))];
  return htmls.map((html) => ids.reduce((h, id) => h
    .replace(new RegExp(`(\\sid=")${id}(")`, "g"), `$1${id}-${tag}$2`)
    .replace(new RegExp(`url\\(#${id}\\)`, "g"), `url(#${id}-${tag})`), html));
};
const tree = (html, where) => toTree(noAssets(html, where), where, fail);

/*
 * A frame's phone and its pop-out card. In a frame the phone is 76cqw wide and
 * its left edge sits at 12 + dx; the same offsets as a share of the phone keep
 * the card where the store shows it. A card with an anchor is centred on that
 * element once the phone has laid out (AnchoredPop), so `top` is only where it starts.
 */
const pct = (n) => n.toFixed(1) + "%";
function phoneOf(frame, screenHtml, tag, where) {
  const p = frame.pops[0];
  const [screen, popHtml] = ownIds([screenHtml, p ? p.html() : ""], tag);
  const out = { screen: tree(screen, where), tilt: `${frame.phone.rot}deg` };
  if (p) {
    out.pop = {
      screen: tree(popHtml, where + " pop-out"),
      left: pct(((p.x - (12 + frame.phone.dx)) / 76) * 100),
      top: pct(p.y * 100),
      width: pct(Math.min(108, (p.w / 76) * 100)),
      rot: `${p.rot}deg`,
      ...(p.anchor ? { anchor: p.anchor, nudge: p.nudge || 0 } : {}),
    };
  }
  if (frame.file === "05-home-screen") out.cropped = true;
  return out;
}

const STORY_PHONES = Object.fromEntries(MOMENTS.map((m) => [m.id, phoneOf(m.frame, m.screen, m.id.slice(0, 2), m.id)]));
const WINTER_PHONE = phoneOf(WFRAME, WSCREEN, "winter", "winter");

/*
 * The hero holds Today at every part of the day; CSS shows the one for the
 * root's `data-phase`, which the site's layout sets before first paint from the
 * visitor's clock, so the right phone is the first one drawn. Night shows the reveal.
 */
const HERO_FACTS = { rise: DAYFACTS.rise, peak: DAYFACTS.peak, dip: DAYFACTS.dip, evening: DAYFACTS.evening, windDown: DAYFACTS.wind };
const HERO_SLOTS = [
  ...Object.entries(HERO_FACTS).map(([phase, F]) => {
    if (F.phase !== phase) fail(`day.js: the ${phase} moment is in ${F.phase}`);
    return { phase, html: G.llToday(F), caption: `${G.S("today.phaseLabel." + phase)} · ${G.clockText(F.now)}` };
  }),
  { phase: "night", html: IDENTITY, caption: G.S("today.phaseLabel.night") },
];
/* The layout's pre-paint script names the parts of the day in this order; the hero's data is indexed by it. */
const PARTS = ["rise", "peak", "dip", "evening", "windDown", "night"];
const layout = fs.readFileSync(path.join(SITE, "app/layout.tsx"), "utf8");
if (!layout.includes(`var phases = ${JSON.stringify(PARTS).replace(/,/g, ", ")}`)) {
  fail("app/layout.tsx no longer names the parts of the day as the hero expects (rise, peak, dip, evening, windDown, night)");
}
if (MOMENTS.slice(0, 5).some((m, i) => m.frame.phase !== PARTS[i])) fail("the store frames 01–05 are no longer rise → wind-down in order");
const HERO_PHONES = HERO_SLOTS.map((s) => ({ phase: s.phase, screen: tree(ownIds([s.html], "hero-" + s.phase)[0], "hero " + s.phase) }));

const CHRONO_SCREEN = tree(ownIds([IDENTITY], "chrono")[0], "chronotype reveal");
const ASK_TREE = tree(ownIds([ASK_SCREEN], "ask")[0], "Ask ARC");
const CHRONOS = ["lion", "bear", "wolf", "dolphin"];
const ANIMALS = Object.fromEntries(CHRONOS.map((t) => {
  const svg = ART.animal[t] && ART.animal[t].awake;
  if (!svg) fail(`ART has no ${t}`);
  return [t, tree(ownIds([svg], "card-" + t)[0], `the ${t}`)];
}));

/* ── the page's data ─────────────────────────────────────────────────────── */

for (const f of ["arc-day.mp4", "arc-day.webp", "arc-day.json", "arc-header.mp4", "arc-header.webp"]) {
  if (!fs.existsSync(path.join(MEDIA, f))) {
    fail(`scripts/landing/dist/media/${f} is missing. In the app repo run\n` +
      `    node appstore/generator/app-preview.js --web="${MEDIA}"\n` +
      `    node appstore/generator/creative-motion.js --web="${MEDIA}"`);
  }
}
/* The film's chapters are its title cards, timed by the renderer. */
const FILM = JSON.parse(fs.readFileSync(path.join(MEDIA, "arc-day.json"), "utf8"));
if (FILM.chapters.length !== 6) fail(`arc-day.json: ${FILM.chapters.length} chapters, expected one per store frame`);

/*
 * The In-App Event the winter section leads with, as submitted in App Store
 * Connect; after `until` it reads "Dark mornings". The section itself shows in
 * the dark-morning months, 1 Nov to 28 Feb, wherever the page is read.
 */
const WINTER_EVENT = { name: "Winter Light Window", from: "21 Dec", to: "21 Jan", until: 20270121 };
const [wy, wm, wd] = WINTER.date;
const wDate = new Date(wy, wm - 1, wd).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
if (WINTER.hero.at !== WINTER.windowStart || WINTER.hero.reason !== "sunrise") {
  fail("winter: the light ask no longer sits at sunrise; the section's facts would be wrong");
}

/* "9 AM", or "9:30 AM" off the hour: the reveal's way of writing its hours. */
const hour = (min) => {
  const m = ((min % 1440) + 1440) % 1440, hh = Math.floor(m / 60), mm = m % 60;
  return `${hh % 12 || 12}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${hh < 12 ? "AM" : "PM"}`;
};
const capText = (cap) => cap.replace(/<br>/g, " ").replace(/<\/?em>/g, "");
const DRINKS = ["espresso", "drip_coffee", "double_espresso", "cold_brew", "matcha", "black_tea", "energy_drink"];
const sens = (id) => ({
  id,
  label: G.S(`onboarding.sensitivity.options.${id}.label`),
  sub: G.S(`onboarding.sensitivity.options.${id}.sub`),
});

const DATA = {
  moments: MOMENTS.map((m, i) => {
    if (!G.SKY[i]) fail(`${m.id}: no sky`);
    return {
      id: m.id,
      time: G.clockText(m.at),
      label: G.S("today.phaseLabel." + m.frame.phase),
      title: capText(m.frame.cap),
      sky: { zen: G.SKY[i].zen, hor: G.SKY[i].hor },
    };
  }),
  hero: PARTS.map((phase, i) => ({
    phase,
    sky: { zen: G.SKY[i].zen, hor: G.SKY[i].hor },
    accent: phase === "night" ? "#C9CFFF" : G.PHASE[phase].accent,
    stars: i >= 4 ? "0.85" : "0",
    caption: HERO_SLOTS[i].caption,
  })),
  film: {
    duration: FILM.duration,
    width: FILM.width,
    height: FILM.height,
    label: `ARC's app preview: one day with the app, in ${Math.round(FILM.duration)} seconds`,
    chapters: FILM.chapters.map((c, i) => ({
      start: c.start,
      end: i + 1 < FILM.chapters.length ? FILM.chapters[i + 1].start : FILM.duration,
      title: c.title,
    })),
  },
  winter: {
    season: { from: 1101, to: 228 },
    event: WINTER_EVENT,
    place: WINTER.place,
    date: wDate,
    wake: G.clockText(WINTER.wake),
    sunrise: G.clockText(WINTER.sunrise),
    opens: G.clockText(WINTER.windowStart),
    now: G.clockText(WINTER.now),
    sentence: G.S("today.sentence." + WINTER.sentenceKey, { until: G.dur(WINTER.wait) }),
    phoneLabel: `ARC at ${G.clockText(WINTER.now)} on ${wDate} in ${WINTER.place}, before sunrise`,
  },
  cutoff: {
    label: G.S("today.cutoffLabel"),
    question: G.S("onboarding.sensitivity.q"),
    sensitivity: ["high", "normal", "low"].map(sens),
    drinks: DRINKS.map((id) => ({ id, name: G.S(`caffeineSheet.drinks.${id}`), mg: engine.caffeine.CAFFEINE_SOURCES[id].mg })),
    defaultDrink: "drip_coffee",
    halfLife: engine.caffeine.CAFFEINE_HALF_LIFE,
    targetMg: engine.cutoff.TARGET_AT_BED_MG,
  },
  ask: { T: ASK_T, action: ASK_ACTION, now: ASK_NOW, fg: askFg },
  chrono: {
    sub: capText(frameById["06-your-chronotype"].sub),
    sharpestLabel: G.S("onboarding.identity.sharpest"),
    types: CHRONOS.map((t) => {
      const P = tokens.chronotype[t];
      const [from, to] = SHARPEST[t];
      return {
        id: t,
        name: G.S(`onboarding.identity.types.${t}.name`),
        tagline: G.S(`onboarding.identity.types.${t}.tagline`),
        blurb: G.S(`onboarding.identity.types.${t}.blurb`),
        accent: P.accent,
        stops: [P.stops[0], P.stops[1], P.stops[2]],
        upAt: G.clockText(TYPE_WAKE[t]),
        sharpest: `${hour(from)}–${hour(to)}`,
      };
    }),
  },
};
if (G.MISSES.length) fail("missing strings: " + [...new Set(G.MISSES)].join(", "));
if (JSON.stringify(DATA).match(/‹[\w.]+›/)) fail("a string rendered a missing-string marker");

/* ── the class check ─────────────────────────────────────────────────────── */

/*
 * The page's classes and the app screens' classes share one document.
 *
 * The first build named the day's scenes `.moment`, which the screens use for
 * the full-screen moment sheet (`position:absolute; inset:0`), and all five
 * scenes landed on top of the hero. So: every class the page's components use
 * must be styled by app/landing.css, app/site.css or the screens, and no class
 * styled in either stylesheet may be one the screens style. `.phone`, `.screen` and `.pop`
 * are restyled on purpose, scoped under `.device`.
 */
const classSet = (css) => new Set(
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\([^)]*\)/g, "").matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]),
);
/* The page's own stylesheet, and the site's shared one (header, footer, calculator, FAQ, closing). */
const pageCssFiles = ["landing.css", "site.css"].map((f) => path.join(SITE, "app", f));
const ours = new Set(pageCssFiles.flatMap((f) => [...classSet(fs.readFileSync(f, "utf8"))]));
const theirs = classSet(PHONE_CSS);
const RESTYLED = new Set(["phone", "screen", "pop"]);
const clash = [...ours].filter((c) => theirs.has(c) && !RESTYLED.has(c));
if (clash.length) fail("app/landing.css or app/site.css styles classes the app screens style too: " + clash.join(", "));
/* Class names in the components: the string parts of every className="…" and className={…}. */
const used = new Map();
for (const f of fs.readdirSync(LANDING).filter((f) => f.endsWith(".tsx"))) {
  const src = fs.readFileSync(path.join(LANDING, f), "utf8");
  for (const m of src.matchAll(/className=(?:"([^"]*)"|\{)/g)) {
    let expr = m[1];
    if (expr === undefined) {
      let depth = 1, i = m.index + m[0].length;
      for (; i < src.length && depth; i++) depth += src[i] === "{" ? 1 : src[i] === "}" ? -1 : 0;
      const e = src.slice(m.index + m[0].length, i - 1);
      expr = [...e.matchAll(/"([^"]*)"|'([^']*)'/g), ...e.matchAll(/`([^`]*)`/g)]
        .map((x) => (x[1] ?? x[2] ?? "").replace(/\$\{[^}]*\}/g, " ")).join(" ");
    }
    for (const c of expr.split(/\s+/)) if (/^[a-z][\w-]*$/.test(c)) used.set(c, f);
  }
}
const unstyled = [...used].filter(([c]) => !ours.has(c) && !theirs.has(c)).map(([c, f]) => `${c} (${f})`);
if (unstyled.length) fail("the page uses classes nothing styles: " + unstyled.join(", "));

/* ── write ───────────────────────────────────────────────────────────────── */

async function main() {
  const banner = "Generated by scripts/landing/build.js from the app repo. Do not edit: npm run landing.";
  const write = (rel, text) => {
    const file = path.join(SITE, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    console.log(`  → ${rel}  ${(Buffer.byteLength(text) / 1024).toFixed(0)} KB`);
  };
  console.log("");

  write("components/landing/generated/data.ts",
    `/* ${banner} */\nimport type { LandingData } from "../types";\n\n` +
    `export const DATA: LandingData = ${JSON.stringify(DATA, null, 2)};\n`);

  /* The trees are large and only ever read on the server; JSON.parse keeps tsc from inferring a type for each node. */
  const screens = { HERO_PHONES, STORY_PHONES, WINTER_PHONE, CHRONO_SCREEN, ASK_SCREEN: ASK_TREE, ANIMALS };
  const json = (v) => `JSON.parse(${JSON.stringify(JSON.stringify(v))})`;
  write("components/landing/generated/screens.ts",
    `/* ${banner}\n *\n * The App Store generator's screens as element trees for components/landing/AppScreen.tsx.\n */\n` +
    `import type { Chronotype, MomentId, Phase, Phone, ScreenNode } from "../types";\n\n` +
    `export const HERO_PHONES: { phase: Phase; screen: ScreenNode }[] = ${json(screens.HERO_PHONES)};\n` +
    `export const STORY_PHONES: Record<MomentId, Phone> = ${json(screens.STORY_PHONES)};\n` +
    `export const WINTER_PHONE: Phone = ${json(screens.WINTER_PHONE)};\n` +
    `export const CHRONO_SCREEN: ScreenNode = ${json(screens.CHRONO_SCREEN)};\n` +
    `export const ASK_SCREEN: ScreenNode = ${json(screens.ASK_SCREEN)};\n` +
    `export const ANIMALS: Record<Chronotype, ScreenNode> = ${json(screens.ANIMALS)};\n`);

  write("components/landing/generated/engine.ts",
    `/* eslint-disable */\n// @ts-nocheck\n/* ${banner}\n *\n * The app's lib/cutoff.ts and lib/caffeine.ts, compiled, so the page's calculator gives the app's answer.\n */\n` +
    `import type { Engine } from "../types";\n\nexport const ENGINE: Engine = ${ENGINE_SRC};\n`);

  write("components/landing/generated/phone.css", `/* ${banner} The App Store generator's phone styles. */\n${PHONE_CSS}\n`);

  /* The film, the closing band, the brand icon and the screens' grain. */
  fs.mkdirSync(PUBLIC_MEDIA, { recursive: true });
  const files = ["arc-day.mp4", "arc-day.webp", "arc-header.mp4", "arc-header.webp"];
  for (const f of files) fs.copyFileSync(path.join(MEDIA, f), path.join(PUBLIC_MEDIA, f));
  await sharp(path.join(ROOT, "assets/images/icon-dark.png")).resize(128, 128).webp({ quality: 84 }).toFile(path.join(PUBLIC_MEDIA, "arc-icon.webp"));
  await sharp(path.join(ROOT, "assets/grain.png")).resize(128, 128, { fit: "inside" }).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_MEDIA, "grain.png"));
  console.log(`  → public/media/  ${[...files, "arc-icon.webp", "grain.png"].join(", ")}`);

  console.log(`\n  ${MOMENTS.length} moments and the winter morning, all status-bar times match the page`);
  console.log(`  the film (${FILM.duration.toFixed(1)}s, ${FILM.chapters.length} chapters) and the closing band from scripts/landing/dist/media`);
  console.log(`  ${used.size} classes in the components, all styled; none shared with the screens but phone, screen, pop\n`);

  if (SHOOT_URL) await shoot(SHOOT_URL);
  else console.log("  The social card (public/og.png) is unchanged; with the site running, npm run landing:shots redraws it.\n");
}

/*
 * The social card, from the running site at 10:20 in the morning, and
 * full-page shots at a desktop and a phone width for a look.
 */
async function shoot(base) {
  const puppeteer = appRequire("puppeteer");
  const browser = await puppeteer.launch({ headless: "new", args: ["--font-render-hinting=none", "--force-color-profile=srgb"] });
  const out = path.join(__dirname, "dist");
  try {
    const page = await browser.newPage();
    const open = async (at) => {
      await page.goto(`${base}/?at=${at}`, { waitUntil: "networkidle0", timeout: 120000 });
      await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
      await page.evaluate(() => document.fonts.ready);
      await new Promise((r) => setTimeout(r, 1900));
    };
    await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
    await open("10:20");
    await page.screenshot({ path: path.join(SITE, "public", "og.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });
    console.log("  → public/og.png");
    for (const [name, width, dsf] of [["desktop", 1440, 1], ["phone", 390, 2]]) {
      await page.setViewport({ width, height: 900, deviceScaleFactor: dsf });
      await open("15:20");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 0) console.log(`  ! ${name}: the page scrolls sideways by ${overflow}px`);
      await page.screenshot({ path: path.join(out, `check-${name}.png`), fullPage: true });
      console.log(`  scripts/landing/dist/check-${name}.png`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => fail(e.stack || String(e)));
