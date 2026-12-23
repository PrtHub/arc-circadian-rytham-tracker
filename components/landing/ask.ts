/*
 * Ask ARC on the website: the questions and answers of the app's
 * components/today/AskSheet.tsx, worked out the way it works them out.
 *
 * Same questions and wording (the app's locale strings, passed in as `T`),
 * same cutoff engine (the app's lib/cutoff.ts and lib/caffeine.ts, compiled by
 * scripts/landing/build.js), same doses as the sheet's constants. The build
 * runs this too, to check the sheet's first answer against the Today behind it.
 *
 * The site knows less than the app. Nothing is logged, so nothing has moved
 * the cutoff and the "moved" and "spent" questions never come up, and there is
 * no recovery shift. Everything else is the sheet's own logic, line for line.
 */
import type { Engine, Sensitivity } from "./types";

const ESPRESSO_MG = 63;
const GREEN_TEA_MG = 28;
const BLACK_TEA_MG = 47;

export type AskId = "how" | "espresso" | "tea" | "limit" | "action";

export interface AskInput {
  bed: string;
  sens: Sensitivity;
  dose: number;
  now: Date;
  action: string;
}

export function makeAsk(engine: Engine, T: Record<string, string>, clockText: (min: number) => string) {
  function t(key: string, args?: Record<string, string | number>) {
    const raw = T[key];
    if (typeof raw !== "string") throw new Error("ask: no string " + key);
    return raw.replace(/\{\{(\w+)\}\}/g, (m, k: string) => (args && k in args ? String(args[k]) : m));
  }
  /* lib/duration.ts */
  function dur(mins: number) {
    const total = Math.abs(Math.round(mins));
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (h === 0) return t("duration.minutes", { m });
    if (m === 0) return t("duration.hours", { h });
    return t("duration.hoursMinutes", { h, m });
  }
  const minutesOf = (hhmm: string) => {
    const [h, m] = hhmm.split(":");
    return Number(h) * 60 + Number(m);
  };

  function answer(id: AskId, o: AskInput): string[] {
    const limit = engine.cutoff.TARGET_AT_BED_MG;
    const bedClock = clockText(minutesOf(o.bed));
    const cut = (dose: number) =>
      engine.cutoff.computeCutoff({ bedtime: o.bed, sensitivity: o.sens, entries: [], nextDoseMg: dose, now: o.now });
    switch (id) {
      case "action":
        return [t("today.why." + o.action)];
      case "how": {
        const hl = engine.caffeine.CAFFEINE_HALF_LIFE[o.sens] || engine.caffeine.CAFFEINE_HALF_LIFE.normal;
        const plain = cut(o.dose);
        const lead = Math.round(hl * Math.log2(o.dose / limit) * 60);
        return [
          o.dose <= limit
            ? t("today.ask.a.howSmall", { bed: bedClock, limit, dose: o.dose, cutoff: clockText(plain.minutes) })
            : t("today.ask.a.how", {
                bed: bedClock,
                limit,
                hl: hl.toLocaleString("en"),
                dose: o.dose,
                hours: dur(lead),
                cutoff: clockText(plain.minutes),
              }),
        ];
      }
      case "espresso": {
        const c = cut(ESPRESSO_MG);
        if (c.exhausted) return [t("today.ask.a.espressoSpent", { limit })];
        if (c.passed) return [t("today.ask.a.espressoPassed", { mg: ESPRESSO_MG, time: clockText(c.minutes) })];
        return [t("today.ask.a.espresso", { mg: ESPRESSO_MG, time: clockText(c.minutes) })];
      }
      case "tea": {
        const green = cut(GREEN_TEA_MG);
        const black = cut(BLACK_TEA_MG);
        const fits = (x: { exhausted: boolean; passed: boolean }) => !x.exhausted && !x.passed;
        const mg = { greenMg: GREEN_TEA_MG, blackMg: BLACK_TEA_MG };
        if (fits(black) && green.minutes === black.minutes) return [t("today.ask.a.teaSame", { ...mg, time: clockText(green.minutes) })];
        if (fits(black))
          return [t("today.ask.a.tea", { ...mg, green: clockText(green.minutes), black: clockText(black.minutes) })];
        if (fits(green)) return [t("today.ask.a.teaGreenOnly", { ...mg, green: clockText(green.minutes) })];
        if (!green.exhausted) return [t("today.ask.a.teaLate")];
        return [t("today.ask.a.teaNone", { limit })];
      }
      case "limit":
        return [t("today.ask.a.limit1", { limit }), t("today.ask.a.limit2", { limit, bed: bedClock })];
    }
  }

  function question(id: AskId, o: AskInput) {
    return t("today.ask.q." + id, { limit: engine.cutoff.TARGET_AT_BED_MG, title: t("today.action." + o.action + ".title") });
  }

  /* What else is worth asking, as the sheet offers it to someone who drinks coffee and has logged nothing. */
  function offered(asked: AskId[]) {
    return (["how", "espresso", "tea", "limit", "action"] as AskId[]).filter((id) => !asked.includes(id)).slice(0, 3);
  }

  return { answer, question, offered };
}
