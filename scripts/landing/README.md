# arccircadian.com home page

The home page is React: `components/landing/*.tsx`, styled by `app/landing.css` and the site's
shared `app/site.css` (header, footer, buttons, calculator fields and result, FAQ list, closing
band, which every page uses), rendered by `app/page.tsx`. Everything the app itself states on it (the phones, the times on them, phase
names, the cutoff maths, chronotype facts) is exported from the app repo by this folder's build
into `components/landing/generated/`, so the page never carries a second copy of it.

```bash
npm run landing          # writes components/landing/generated/ and public/media/
npm run landing:shots    # also the social card (public/og.png) and full-page shots in
                         # scripts/landing/dist/, from the running site (localhost:3000)
node scripts/landing/build.js --shoot=http://localhost:3107   # shots from another address
```

The app repo is `D:/apps/chrono`, or wherever `ARC_APP` points.

## What is written by hand, and what is generated

| File | |
|---|---|
| `components/landing/Landing.tsx` | the page, section by section |
| `Hero.tsx`, `Day.tsx`, `Winter.tsx`, `CutoffSection.tsx`, `Chronotypes.tsx`, `Faq.tsx`, `Closing.tsx`, `LandingHeader.tsx` (the footer is the site's `components/Footer.tsx`) | the sections and all their marketing copy |
| `HeroFrame.tsx`, `DayStory.tsx`, `Film.tsx`, `Cutoff.tsx`, `WinterGate.tsx`, `BandVideo.tsx`, `StoreLink.tsx`, `AnchoredPop.tsx` | the client components: the visitor's sky and dial, the scrolling day, the film dialog, the calculator and Ask ARC, the winter season, the band, App Store links with the desktop QR code, pop-out cards |
| `ask.ts` | Ask ARC's questions and answers, line for line from the app's `AskSheet.tsx` |
| `AppScreen.tsx`, `Device.tsx` | render an app screen (an element tree) inside an iPhone |
| `types.ts` | the shape of everything generated, so a changed fact fails `tsc` |
| `app/landing.css` | the page's own styles |
| `app/site.css` | the styles every page shares with it |
| `components/landing/generated/*` | **generated, do not edit**: `data.ts` (facts and app copy), `screens.ts` (the phones), `engine.ts` (the cutoff maths), `phone.css` (the phones' styles) |
| `public/media/arc-day.*`, `arc-header.*`, `arc-icon.webp`, `grain.png` | **generated**: the film, the closing band, the brand icon, the screens' grain |
| `public/og.png` | **generated** by `npm run landing:shots` |

The site keeps the metadata and JSON-LD in `app/page.tsx`, and the pre-paint script in
`app/layout.tsx` that sets `data-phase` and the sky before the first frame: the hero shows the
phone for `data-phase`, and the build refuses to run if that script no longer names the parts
of the day as the hero expects.

## The phones

The phones are the App Store generator's own screen functions, the same markup as the store
screenshots, run here against the locale files. `screen-tree.js` turns that markup into element
trees (`[tag, props, ...children]` with React's prop names), and `AppScreen.tsx` creates them as
React elements, on the server. Nothing is injected as HTML.

Ask ARC's phone is live: `CutoffSection.tsx` hands the sheet's thread, chips and Done button to
components in `Cutoff.tsx` through `AppScreen`'s `slots`, and they answer from the calculator's
bedtime and drink.

## What comes from where

| On the page | Source (app repo) |
|---|---|
| Phones and pop-out cards | `appstore/generator/screens.js` and `frames.js` |
| The status-bar times and what each phone says | `appstore/generator/day.js`, which runs the app's engine for one Bear's day and asserts the answers |
| Bears, Lions, Wolves, Dolphins, the scenes behind them, the icons | the app's own React components and Ionicons font, drawn by `appstore/generator/art.js` and `ttf-glyphs.js` |
| The winter phone and its facts (London, 21 December, sunrise 8:04) | `winterFrame` in `frames.js` and `appstore/generator/winter.js` |
| Phone styling | the generator's stylesheet, `appstore/generator/index.html` |
| App copy: phase labels, the cutoff label, chronotype names, the caffeine questions, Ask ARC's answers | `locales/en/*.json` |
| The coffee calculator and Ask ARC | `lib/cutoff.ts` and `lib/caffeine.ts`, compiled into `generated/engine.ts` |
| Chronotype rules and sharpest hours | the wake-time table in `components/onboarding/steps.tsx`, and `computeProtocol` in `lib/protocol.ts` |
| Card colours | `constants/tokens.js` |

Marketing copy (headlines, the lines under each moment, the FAQ) is in the section components.
The In-App Event's name and dates are `WINTER_EVENT` in `build.js`.

## The film and the closing band

They are the App Store's app preview and header video, rendered again for the web by the
generator, in the app repo:

```bash
node appstore/generator/app-preview.js --web="D:/products/arc-circadian-rytham-tracker/scripts/landing/dist/media"
node appstore/generator/creative-motion.js --web="D:/products/arc-circadian-rytham-tracker/scripts/landing/dist/media"
```

`dist/` is not committed; the build copies the files into `public/media/`. The film is
590 × 1280 with its score, and its chapters are its title cards, timed by the renderer
(`arc-day.json`). The band is the header at 1920 × 822, silent. Re-render them when the store
versions change.

The film opens in a dialog from the hero or the header, from the start with sound on; closing it
stops it. The band plays muted while on screen. Visitors who prefer reduced motion see posters.

## The winter section

It shows from 1 November to 28 February: dark mornings, wherever the page is read. Until
21 January 2027 it leads with the In-App Event, "Winter Light Window · 21 Dec – 21 Jan"; after
that the line reads "Dark mornings".

## What the build refuses

- a string key that does not resolve, in the page data or in any phone
- a phone whose status-bar clock differs from the time printed beside it, the winter phone included
- a compiled cutoff engine that gives an implausible answer, or an Ask ARC answer without the cutoff
- a chronotype whose typical wake time falls outside its own rule
- a winter morning whose light ask no longer sits at sunrise
- screen markup React would not render as the browser did: an attribute without a React name,
  nesting a browser repairs, a form control, an unclosed tag
- a class in `app/landing.css` or `app/site.css` that the app screens also style, or a class in the components
  that nothing styles
- the film or the band missing from `dist/media/`

## Seeing another hour or day

The hero's sky, sun and phone follow the visitor's local time. Add `?at=15:20` to the URL to
see any hour, and `?on=2027-03-10` to see the page on another date (the winter section and
its event line).
