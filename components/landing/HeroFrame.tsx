"use client";

import { useEffect, useState, type ReactNode } from "react";
import { clockText, partOfDay, visitorMinutes } from "./clock";
import { vars } from "./vars";
import type { LandingData } from "./types";
import { useClient } from "./useClient";

/**
 * The hero, under the visitor's own sky. Every phase's phone is already in it
 * and CSS shows the one for the root's `data-phase`, which the layout sets
 * before first paint, so the right phone is the first one drawn. This adds the
 * sky's colours and the dial: the lit arc is the day so far (6 AM on the left,
 * 6 PM on the right) and the sun travels to the visitor's hour once the page is up.
 */
export function HeroFrame({ skies, children }: { skies: LandingData["hero"]; children: ReactNode }) {
  const now = useClient(visitorMinutes, null);
  const [lit, setLit] = useState<number | null>(null);
  const part = now === null ? null : skies[partOfDay(now)];

  useEffect(() => {
    if (now === null || !part) return;
    document.documentElement.setAttribute("data-phase", part.phase);
    /* Two frames, so the arc is drawn at zero first and then sweeps to the hour. */
    const sinceSix = Math.min(12, Math.max(0, now / 60 - 6));
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setLit(sinceSix));
    });
    return () => cancelAnimationFrame(frame);
  }, [now, part]);

  const night = now !== null && (now < 6 * 60 || now >= 18 * 60);
  return (
    <section
      className={`hero${night ? " is-night" : ""}`}
      id="top"
      data-phase={part?.phase}
      style={
        part
          ? vars({
              "--zen": part.sky.zen,
              "--hor": part.sky.hor,
              "--acc": part.accent,
              "--stars": part.stars,
              ...(lit === null ? {} : { "--lit": lit.toFixed(3), "--sun-a": `${((lit / 12) * 180).toFixed(2)}deg` }),
            })
          : undefined
      }
    >
      {children}
    </section>
  );
}

/** "3:50 PM where you are", once the visitor's clock is known. */
export function NowLine({ children }: { children: ReactNode }) {
  const text = useClient(() => `${clockText(visitorMinutes())} where you are`, null);
  return <span>{text ?? children}</span>;
}
