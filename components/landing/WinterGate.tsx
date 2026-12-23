"use client";

import type { ReactNode } from "react";
import { visitorDate } from "./clock";
import type { LandingData } from "./types";
import { useClient } from "./useClient";

/* Today as yyyymmdd, from the visitor's calendar. */
const today = () => {
  const d = visitorDate();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};

/** The winter section, shown in the dark-morning months wherever the page is read. */
export function WinterGate({ season, children }: { season: LandingData["winter"]["season"]; children: ReactNode }) {
  const ymd = useClient(today, null);
  const md = ymd === null ? null : ymd % 10000;
  /* The season runs over New Year: in it on or after `from`, or on or before `to`. */
  const inSeason =
    md === null || (season.from > season.to ? md >= season.from || md <= season.to : md >= season.from && md <= season.to);
  return (
    <section className="winter" id="winter" aria-labelledby="winter-title" hidden={!inSeason}>
      {children}
    </section>
  );
}

/** The In-App Event's name and dates while it runs, then just "Dark mornings". */
export function WinterKicker({ event }: { event: LandingData["winter"]["event"] }) {
  const ymd = useClient(today, null);
  if (ymd !== null && ymd > event.until) return <span>Dark mornings</span>;
  return (
    <span>
      {event.name} · {event.from} – {event.to}
    </span>
  );
}
