import { DayStory, type Step } from "./DayStory";
import { Device } from "./Device";
import { DATA } from "./generated/data";
import { STORY_PHONES } from "./generated/screens";
import type { MomentId } from "./types";

/* The one line under each moment's headline. The headlines, times and phones are the app's. */
const LINE: Record<MomentId, string> = {
  "01-why-youre-tired":
    "One sentence on what your body is doing, and the one thing that helps. This morning, that’s twenty minutes of daylight.",
  "02-last-safe-coffee": "Worked out from your bedtime and how fast you clear caffeine. Log a cup and the time moves.",
  "03-learns-your-dip":
    "Tap when you crash. After about ten days ARC plans around the dip it measured, not the one you guessed.",
  "04-see-it-working":
    "Crashes counted week by week, and five-day experiments that say so plainly when something made no difference.",
  "05-home-screen": "Widgets that change with your phase: the sentence, the one thing to do, and your coffee cutoff.",
  "06-your-day": "Everything you logged, in order. Fix a time or add what you missed, and the rest of ARC updates.",
};

/* A link under a moment, where the page has more on it. */
const MORE: Partial<Record<MomentId, Step["more"]>> = {
  "02-last-safe-coffee": { href: "#cutoff", text: "Try it with your bedtime" },
};

export function Day() {
  const steps: Step[] = DATA.moments.map((m) => ({ ...m, line: LINE[m.id], more: MORE[m.id] }));
  return (
    <DayStory
      steps={steps}
      phones={DATA.moments.map((m) => (
        <Device key={m.id} phone={STORY_PHONES[m.id]} />
      ))}
      heading={
        <>
          <h2 id="day-title">It explains today, and proves it over weeks.</h2>
          <p>Every screen here is the real app, on one Bear’s day: up at 7:00, in bed at 11:00, one coffee at 8:30.</p>
        </>
      }
    />
  );
}
