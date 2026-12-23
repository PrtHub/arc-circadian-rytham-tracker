/* Clock arithmetic the page shares, written the way the app writes times ("5:54 PM"). */

export function clock(min: number) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return { time: `${h % 12 || 12}:${mm < 10 ? "0" : ""}${mm}`, suffix: h < 12 ? "AM" : "PM" };
}

export function clockText(min: number) {
  const c = clock(min);
  return `${c.time} ${c.suffix}`;
}

/** "23:00" → 1380. */
export function minutesOf(hhmm: string) {
  const [h, m] = hhmm.split(":");
  return Number(h) * 60 + Number(m);
}

/** The visitor's clock in minutes. `?at=15:20` shows another hour, for checking the page. */
export function visitorMinutes() {
  const q = /[?&]at=(\d{1,2}):(\d{2})/.exec(window.location.search);
  if (q) return Number(q[1]) * 60 + Number(q[2]);
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/** The part of the day an hour falls in, as the layout's pre-paint script works it out: 0 rise … 4 wind-down, 5 night. */
export function partOfDay(min: number) {
  const h = min / 60;
  return h >= 23 || h < 4 ? 5 : h < 9 ? 0 : h < 13 ? 1 : h < 17.5 ? 2 : h < 21 ? 3 : 4;
}

/** The visitor's date. `?on=2027-03-10` shows another day, for checking the page. */
export function visitorDate() {
  const q = /[?&]on=(\d{4})-(\d{2})-(\d{2})/.exec(window.location.search);
  return q ? new Date(Number(q[1]), Number(q[2]) - 1, Number(q[3]), 12) : new Date();
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
