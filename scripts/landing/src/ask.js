/*
 * Ask ARC on the website: the questions and answers of
 * components/today/AskSheet.tsx, worked out the way it works them out.
 *
 * Same questions and wording (the app's locale strings, passed in as `T`),
 * same cutoff engine (lib/cutoff.ts and lib/caffeine.ts, compiled by
 * build.js), same doses as the sheet's constants. build.js runs this for the
 * sheet's first state and inlines it into the page's script, which runs it
 * again each time a question is tapped or the calculator changes.
 *
 * The site knows less than the app. Nothing is logged, so nothing has moved
 * the cutoff and the "moved" and "spent" questions never come up, and there is
 * no recovery shift. Everything else is the sheet's own logic, line for line.
 *
 * ES5, because it runs as written inside the page's script.
 */
function makeAsk(ENGINE, T, clockText) {
  "use strict";
  var ESPRESSO_MG = 63;
  var GREEN_TEA_MG = 28;
  var BLACK_TEA_MG = 47;

  function t(key, args) {
    var raw = T[key];
    if (typeof raw !== "string") throw new Error("ask: no string " + key);
    return raw.replace(/\{\{(\w+)\}\}/g, function (m, k) {
      return args && k in args ? String(args[k]) : m;
    });
  }
  /* lib/duration.ts */
  function dur(mins) {
    var total = Math.abs(Math.round(mins));
    var h = Math.floor(total / 60), m = total % 60;
    if (h === 0) return t("duration.minutes", { m: m });
    if (m === 0) return t("duration.hours", { h: h });
    return t("duration.hoursMinutes", { h: h, m: m });
  }
  function minutesOf(hhmm) {
    var p = hhmm.split(":");
    return Number(p[0]) * 60 + Number(p[1]);
  }

  /* o: { bed: "23:00", sens: "normal", dose: 95, now: Date, action: "getLight" } */
  function answer(id, o) {
    var limit = ENGINE.cutoff.TARGET_AT_BED_MG;
    var bedClock = clockText(minutesOf(o.bed));
    function cut(dose) {
      return ENGINE.cutoff.computeCutoff({ bedtime: o.bed, sensitivity: o.sens, entries: [], nextDoseMg: dose, now: o.now });
    }
    switch (id) {
      case "action":
        return [t("today.why." + o.action)];
      case "how": {
        var hl = ENGINE.caffeine.CAFFEINE_HALF_LIFE[o.sens] || ENGINE.caffeine.CAFFEINE_HALF_LIFE.normal;
        var plain = cut(o.dose);
        var lead = Math.round(hl * Math.log2(o.dose / limit) * 60);
        return [o.dose <= limit
          ? t("today.ask.a.howSmall", { bed: bedClock, limit: limit, dose: o.dose, cutoff: clockText(plain.minutes) })
          : t("today.ask.a.how", { bed: bedClock, limit: limit, hl: hl.toLocaleString("en"), dose: o.dose, hours: dur(lead), cutoff: clockText(plain.minutes) })];
      }
      case "espresso": {
        var c = cut(ESPRESSO_MG);
        if (c.exhausted) return [t("today.ask.a.espressoSpent", { limit: limit })];
        if (c.passed) return [t("today.ask.a.espressoPassed", { mg: ESPRESSO_MG, time: clockText(c.minutes) })];
        return [t("today.ask.a.espresso", { mg: ESPRESSO_MG, time: clockText(c.minutes) })];
      }
      case "tea": {
        var green = cut(GREEN_TEA_MG), black = cut(BLACK_TEA_MG);
        var fits = function (x) { return !x.exhausted && !x.passed; };
        var mg = { greenMg: GREEN_TEA_MG, blackMg: BLACK_TEA_MG };
        if (fits(black) && green.minutes === black.minutes)
          return [t("today.ask.a.teaSame", { greenMg: mg.greenMg, blackMg: mg.blackMg, time: clockText(green.minutes) })];
        if (fits(black))
          return [t("today.ask.a.tea", { greenMg: mg.greenMg, blackMg: mg.blackMg, green: clockText(green.minutes), black: clockText(black.minutes) })];
        if (fits(green)) return [t("today.ask.a.teaGreenOnly", { greenMg: mg.greenMg, blackMg: mg.blackMg, green: clockText(green.minutes) })];
        if (!green.exhausted) return [t("today.ask.a.teaLate")];
        return [t("today.ask.a.teaNone", { limit: limit })];
      }
      case "limit":
        return [t("today.ask.a.limit1", { limit: limit }), t("today.ask.a.limit2", { limit: limit, bed: bedClock })];
    }
    throw new Error("ask: no question " + id);
  }

  function question(id, o) {
    return t("today.ask.q." + id, { limit: ENGINE.cutoff.TARGET_AT_BED_MG, title: t("today.action." + o.action + ".title") });
  }

  /* What else is worth asking, as the sheet offers it for someone who drinks coffee and has logged nothing. */
  function offered(asked) {
    return ["how", "espresso", "tea", "limit", "action"]
      .filter(function (id) { return asked.indexOf(id) < 0; })
      .slice(0, 3);
  }

  return { answer: answer, question: question, offered: offered };
}
