# ARC: Circadian Rhythm Tracker — Landing Page

Marketing landing page for [ARC](https://arccircadian.com), an iOS app that syncs your schedule with your biology using chronobiology science.

## Stack

- **Next.js 16** (App Router)
- **Tailwind CSS v4**
- **TypeScript**
- Deployed on **Vercel**

## Getting Started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## The home page is generated from the app

The home page's markup, stylesheet, script and clips are built in the app repo by
`web/build.js`, from the App Store screenshot generator's own screen functions, the
app's locale files and its cutoff engine. Do not edit these by hand; rebuild instead:

| File | What it is |
| --- | --- |
| `components/landing/landing-html.ts` | the page's markup |
| `app/landing.css` | its styles, including the app screens' |
| `components/landing/landing-engine.ts` | its script (hero hour, calculator, clips, winter season) |
| `public/media/*.mp4`, `*.webp` | the "In motion" and winter clips, cut from the app's reels, with posters |
| `public/og.png` | the social card, a shot of the page at 10:20 AM |

To rebuild, run these in the app repo:

```bash
node web/clips.js                                             # only when a reel changes
node web/build.js --site="D:/products/arc-circadian-rytham-tracker"
```

What stays here: metadata and JSON-LD in `app/page.tsx`; the App Store links and QR
modal in `components/landing/LandingInteractive.tsx`; and the pre-paint script in
`app/layout.tsx` that sets the sky and `data-phase` before the first frame, which the
hero's phone depends on.

## Project Structure

```
app/
  layout.tsx          # Global metadata, fonts
  page.tsx            # Page composition
  opengraph-image.tsx # Dynamic OG image (1200×630)
  sitemap.ts          # /sitemap.xml
  robots.ts           # /robots.txt

components/
  arc-data.ts         # All content data + JSON-LD schemas
  Nav.tsx
  Hero.tsx
  SocialProof.tsx
  Screenshots.tsx
  PhoneFrame.tsx      # iPhone 16 mockup
  Features.tsx
  HowItWorks.tsx
  Chronotypes.tsx
  Highlights.tsx
  Science.tsx
  Audience.tsx
  Pricing.tsx
  Faq.tsx
  FinalCta.tsx
  Footer.tsx
  AppStoreButton.tsx

public/
  01.png – 08.png     # App Store screenshots
```

## Environment Variables

```bash
NEXT_PUBLIC_SITE_URL=https://arccircadian.com
```

Defaults to `https://arccircadian.com` if not set.

## App Store

[Download ARC on the App Store](https://apps.apple.com/us/app/arc-circadian-rhythm-tracker/id6758214892)
