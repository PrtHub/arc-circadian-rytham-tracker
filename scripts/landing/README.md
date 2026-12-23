# arccircadian.com home page

Built from the app, not written by hand. The app repo (`D:/apps/chrono`, or wherever `ARC_APP`
points) supplies the screens, the copy the app itself states, and the engine; this folder holds
the page around them.

```bash
npm run landing          # writes the page into this site, plus scripts/landing/dist/index.html
npm run landing:check    # also full-page screenshots at 1440 px and 390 px in scripts/landing/dist/
node scripts/landing/build.js --no-site   # dist/ only, the site untouched
```

The site renders the page as modules the build writes whole every time. Nobody edits them:

| In this repo | From |
|---|---|
| `components/landing/landing-html.ts` | the page's markup |
| `app/landing.css` | its `<style>`, the app screens' CSS included |
| `components/landing/landing-engine.ts` | its script, wrapped as `initLanding()` |
| `public/media/arc-day.*`, `arc-header.*` | the film and the closing band, with their posters |
| `public/og.png` | the social card |

The site keeps what is its own: the metadata and JSON-LD in `app/page.tsx`, the App Store
links and QR modal in `LandingInteractive.tsx`, and the pre-paint script in `app/layout.tsx`
that sets `data-phase` and the sky before the first frame. The build refuses to write the site
if that script is gone, because the hero shows its phone by `data-phase`.

`scripts/landing/dist/index.html` is the same page as a standalone document, for looking at it
locally. `dist/` is not committed.

## What comes from where

| On the page | Source (app repo) |
|---|---|
| Phones and pop-out cards | `appstore/generator/screens.js` and `frames.js`, the same markup as the App Store screenshots |
| The status-bar times and what each phone says | `appstore/generator/day.js`, which runs the app's engine for one Bear's day and asserts the answers |
| Bears, Lions, Wolves, Dolphins, the scenes behind them, the icons | the app's own React components and Ionicons font, drawn by `appstore/generator/art.js` and `ttf-glyphs.js` |
| The winter phone and its facts (London, 21 December, sunrise 8:04) | `winterFrame` in `frames.js` and `appstore/generator/winter.js` |
| Phone styling | the generator's stylesheet, `appstore/generator/index.html` |
| App copy: phase labels, the cutoff label, chronotype names, the caffeine questions, Ask ARC's answers | `locales/en/*.json` |
| The coffee calculator and Ask ARC | `lib/cutoff.ts` and `lib/caffeine.ts`, compiled into the page; `src/ask.js` mirrors `components/today/AskSheet.tsx` |
| Chronotype rules and sharpest hours | the wake-time table in `components/onboarding/steps.tsx`, and `computeProtocol` in `lib/protocol.ts` |
| Card colours | `constants/tokens.js` |
| Prices | the paywall's fallbacks |

Marketing copy (headlines, the FAQ, the paragraphs under each moment, the In-App Event's name
and dates) lives in `src/page.html` and in `BODY`, `MOMENTS` and `WINTER_EVENT` in `build.js`.

## The film and the closing band

They are the App Store's app preview and header video, rendered again for the web by the
generator, in the app repo:

```bash
node appstore/generator/app-preview.js --web="D:/products/arc-circadian-rytham-tracker/scripts/landing/dist/media"
node appstore/generator/creative-motion.js --web="D:/products/arc-circadian-rytham-tracker/scripts/landing/dist/media"
```

The film is 590 × 1280 with its score; its chapters are its title cards, timed by the renderer
(`arc-day.json`). The band is the header at 1920 × 822, silent. Re-render them when the store
versions change.

On the page neither loads until it is near the screen. Both play muted while in view and
pause when they leave; the film's Sound button unmutes it, a tap pauses it, and a chapter
jumps to its moment. Visitors who prefer reduced motion see the posters.

## The winter section

It shows from 1 November to 28 February: dark mornings, wherever the page is read. Until
21 January it leads with the In-App Event, "Winter Light Window · 21 Dec – 21 Jan"; after
that the line reads "Dark mornings". Both dates are in `build.js`.

## What the build refuses

- a string key that does not resolve, in the page or in any phone
- a phone whose status-bar clock differs from the time printed beside it, the winter phone included
- a compiled cutoff engine that gives an implausible answer, or an Ask ARC answer without the cutoff
- a chronotype whose typical wake time falls outside its own rule
- a winter morning whose light ask no longer sits at sunrise
- a page class that is also styled by the app screens, or one the page never styles
- the film or the band missing from `dist/media/`
- any placeholder left unfilled

## Seeing another hour or day

The hero's sky, sun and phone follow the visitor's local time. Add `?at=15:20` to the URL to
see any hour, and `?on=2027-03-10` to see the page on another date (the winter section and
its event line).
