/*
 * The shapes of what scripts/landing/build.js exports from the app repo into
 * ./generated. The page's components are written against these; the build
 * writes data that has to satisfy them, so a changed fact fails `tsc`, not the page.
 */

/**
 * One element of an app screen, as React will create it: `[tag, props, ...children]`.
 * Props are already React's (className, strokeWidth, style objects); text is a string.
 */
export type ScreenElement = [tag: string, props: Record<string, unknown> | null, ...children: ScreenNode[]];
export type ScreenNode = ScreenElement | string;

export type Phase = "rise" | "peak" | "dip" | "evening" | "windDown" | "night";
export type Sensitivity = "high" | "normal" | "low";
export type Chronotype = "lion" | "bear" | "wolf" | "dolphin";
export type MomentId =
  | "01-why-youre-tired"
  | "02-last-safe-coffee"
  | "03-learns-your-dip"
  | "04-see-it-working"
  | "05-home-screen"
  | "06-your-day";

/** The card a store frame lifts out of its phone, placed as a share of the phone. */
export interface Pop {
  screen: ScreenNode;
  left: string;
  top: string;
  width: string;
  rot: string;
  /** A selector inside the phone that the card is centred on once laid out. */
  anchor?: string;
  /** Extra offset as a share of the phone's height. */
  nudge?: number;
}

/** A phone as the store frame draws it: the screen, its tilt, and its pop-out card. */
export interface Phone {
  screen: ScreenNode;
  tilt: string;
  pop?: Pop;
  /** The home screen is cut below its widgets, as on the store frame. */
  cropped?: boolean;
}

export interface Sky {
  zen: string;
  hor: string;
}

export interface LandingData {
  /** The day's six moments, in order, with the time on each phone's status bar. */
  moments: { id: MomentId; time: string; label: string; title: string; sky: Sky }[];
  /** The hero's sky at each of the day's six parts, by the index the layout's pre-paint script uses. */
  hero: { phase: Phase; sky: Sky; accent: string; stars: string; caption: string }[];
  film: {
    duration: number;
    width: number;
    height: number;
    label: string;
    chapters: { start: number; end: number; title: string }[];
  };
  winter: {
    /** Month*100 + day: the dark-morning months, which run over New Year. */
    season: { from: number; to: number };
    event: { name: string; from: string; to: string; until: number };
    place: string;
    date: string;
    wake: string;
    sunrise: string;
    opens: string;
    now: string;
    sentence: string;
    phoneLabel: string;
  };
  cutoff: {
    label: string;
    question: string;
    sensitivity: { id: Sensitivity; label: string; sub: string }[];
    drinks: { id: string; name: string; mg: number }[];
    defaultDrink: string;
    halfLife: Record<Sensitivity, number>;
    targetMg: number;
  };
  ask: {
    /** The app's own strings for the sheet, keyed as in its locale files. */
    T: Record<string, string>;
    action: string;
    /** Clock minutes: the Today behind the sheet is at this time. */
    now: number;
    /** The sheet's text colour. */
    fg: string;
  };
  chrono: {
    sub: string;
    sharpestLabel: string;
    types: {
      id: Chronotype;
      name: string;
      tagline: string;
      blurb: string;
      accent: string;
      stops: [string, string, string];
      upAt: string;
      sharpest: string;
    }[];
  };
}

export interface CutoffResult {
  /** Clock minutes past midnight. */
  minutes: number;
  passed: boolean;
  /** True when no drink of that size fits under the bedtime budget at any hour. */
  exhausted: boolean;
}

/** lib/cutoff.ts and lib/caffeine.ts from the app, compiled into ./generated/engine. */
export interface Engine {
  cutoff: {
    TARGET_AT_BED_MG: number;
    computeCutoff(input: {
      bedtime: string;
      sensitivity: Sensitivity;
      entries: { mg: number; consumedAt: number }[];
      nextDoseMg: number;
      now: Date;
    }): CutoffResult;
  };
  caffeine: {
    CAFFEINE_HALF_LIFE: Record<Sensitivity, number>;
  };
}
