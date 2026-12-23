"use client";

import { useState } from "react";
import { AppStoreButton } from "@/components/AppStoreButton";
import { trackShareResult } from "@/lib/app-store";
import {
  CAFFEINE_SENSITIVITIES,
  SLEEP_SAFE_MG,
  halfLifeFor,
  latestSafeCup,
  mgAt,
  type LoggedDrink,
} from "@/lib/caffeine";
import { formatClock, toMinutes } from "@/lib/time";

interface DrinkRow {
  id: string;
  mg: number;
  time: string;
}

// The earliest a "next drink" makes sense; a cutoff before this has effectively passed.
const EARLIEST_DRINK = 5 * 60;

// Today's drinks decaying to bedtime and, when a next drink still fits, that drink at
// the cutoff landing on the 50 mg line: drawn as the homepage calculator draws its curve.
function DecayChart({
  drinks,
  bed,
  halfLife,
  nextAt,
  nextMg,
}: {
  drinks: LoggedDrink[];
  bed: number;
  halfLife: number;
  nextAt: number | null;
  nextMg: number;
}) {
  const start = Math.min(bed - 60, ...drinks.map((d) => d.at), nextAt ?? bed) - 30;
  const end = bed + 75;
  const withNext = nextAt !== null ? [...drinks, { mg: nextMg, at: nextAt }] : drinks;
  const times: number[] = [];
  for (let t = start; t <= end; t += 10) times.push(t);
  const peak = Math.max(SLEEP_SAFE_MG * 1.9, ...times.map((t) => mgAt(withNext, t, halfLife)) ) * 1.08;
  const top = 36;
  const bottom = 170;
  const left = 6;
  const right = 594;
  const x = (t: number) => left + ((t - start) / (end - start)) * (right - left);
  const y = (mg: number) => bottom - (mg / peak) * (bottom - top);
  const line = (list: LoggedDrink[]) =>
    "M" + times.map((t) => `${x(t).toFixed(1)} ${y(mgAt(list, t, halfLife)).toFixed(1)}`).join(" L");
  const answer = line(withNext);

  return (
    <div data-nosnippet>
      <svg className="r-curve" viewBox="0 0 600 210" role="img" aria-label="Caffeine in your system from your first drink to bedtime">
        <defs>
          <linearGradient id="cc-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE0A8" stopOpacity=".3" />
            <stop offset="1" stopColor="#FFE0A8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={left} x2={right} y1={bottom} y2={bottom} stroke="#AFC6D6" strokeOpacity=".35" />
        <path d={`${answer} L ${x(end).toFixed(1)} ${bottom} L ${x(start).toFixed(1)} ${bottom} Z`} fill="url(#cc-fill)" />
        {nextAt !== null && <path d={line(drinks)} fill="none" stroke="#AFC6D6" strokeWidth="2" strokeLinejoin="round" />}
        <path d={answer} fill="none" stroke="#FFE0A8" strokeWidth="2.6" strokeLinejoin="round" />
        <line x1={left} x2={right} y1={y(SLEEP_SAFE_MG)} y2={y(SLEEP_SAFE_MG)} stroke="#AFC6D6" strokeDasharray="5 5" strokeOpacity=".7" />
        <line x1={x(bed)} x2={x(bed)} y1={top - 6} y2={bottom} stroke="#F6FAFD" strokeOpacity=".45" strokeDasharray="2 4" />
        <text x={x(bed) + 6} y={top - 14} textAnchor="end" fill="#F6FAFD" fontSize="17">
          Bed {formatClock(bed)}
        </text>
        {nextAt !== null && (
          <>
            <circle cx={x(nextAt)} cy={y(mgAt(withNext, nextAt, halfLife))} r="5" fill="#FFE0A8" />
            <text x={x(nextAt)} y={bottom + 26} textAnchor="middle" fill="#FFE0A8" fontSize="16">
              {formatClock(nextAt)}
            </text>
          </>
        )}
        <text x={left} y={bottom + 26} fill="#AFC6D6" fontSize="16">
          {formatClock(start)}
        </text>
      </svg>
      <ul className="r-key">
        {nextAt !== null && drinks.length > 0 && (
          <li>
            <i style={{ color: "#AFC6D6" }} />
            Today&apos;s drinks
          </li>
        )}
        {nextAt !== null && (
          <li style={{ color: "#FFE0A8" }}>
            <i />
            With your next drink at {formatClock(nextAt)}
          </li>
        )}
        <li className="is-line">
          <i />
          {SLEEP_SAFE_MG} mg, the bedtime line
        </li>
      </ul>
    </div>
  );
}

const CAFFEINE_DB = [
  { name: "Celsius Energy Drink", amount: 200, category: "Energy" },
  { name: "Monster Energy", amount: 160, category: "Energy" },
  { name: "Red Bull", amount: 80, category: "Energy" },
  { name: "Celsius Heat", amount: 300, category: "Energy" },
  { name: "Rockstar Energy", amount: 160, category: "Energy" },
  { name: "Red Bull Sugarfree", amount: 80, category: "Energy" },
  { name: "Starbucks Brewed (Grande)", amount: 310, category: "Coffee" },
  { name: "Starbucks Double Espresso", amount: 150, category: "Coffee" },
  { name: "Starbucks Cold Brew (Grande)", amount: 205, category: "Coffee" },
  { name: "Starbucks Latte (Grande)", amount: 150, category: "Coffee" },
  { name: "Dunkin' Brewed (Medium)", amount: 210, category: "Coffee" },
  { name: "Dunkin' Iced Coffee (Medium)", amount: 297, category: "Coffee" },
  { name: "Nespresso Capsule", amount: 65, category: "Coffee" },
  { name: "Matcha Green Tea", amount: 70, category: "Tea" },
  { name: "Yerba Mate (8 oz brewed)", amount: 85, category: "Tea" },
  { name: "Black Tea (8oz)", amount: 50, category: "Tea" },
  { name: "Green Tea (8oz)", amount: 35, category: "Tea" },
  { name: "Coca-Cola (12oz)", amount: 34, category: "Soda" },
  { name: "Diet Coke (12oz)", amount: 46, category: "Soda" },
  { name: "Mountain Dew (12oz)", amount: 54, category: "Soda" },
  { name: "Dr Pepper (12oz)", amount: 41, category: "Soda" },
];

const EMBED_SNIPPET =
  '<iframe src="https://arccircadian.com/tools/caffeine-calculator" width="100%" height="600px" frameborder="0"></iframe>\n<p>Caffeine calculator by <a href="https://arccircadian.com/tools/caffeine-calculator">ARC</a></p>';

interface CaffeineCalculatorProps {
  initialDrinkName?: string;
  initialMg?: number;
}

const CATEGORIES = ["Coffee", "Energy", "Tea", "Soda"] as const;
const CUSTOM = "custom";

export default function CaffeineCalculatorClient({ initialDrinkName, initialMg }: CaffeineCalculatorProps = {}) {
  const [targetSleep, setTargetSleep] = useState("23:00");
  const [drinkRows, setDrinkRows] = useState<DrinkRow[]>([
    { id: "d1", mg: initialMg ?? 95, time: "08:00" },
  ]);
  const [caffeineAmount, setCaffeineAmount] = useState(initialMg ?? 100);
  const [selectedDrink, setSelectedDrink] = useState<string>(initialDrinkName ?? CUSTOM);
  const [sensitivity, setSensitivity] = useState("normal");
  const [copied, setCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // A drink page's own drink, if the list doesn't already have it.
  const extra =
    initialDrinkName && initialMg && !CAFFEINE_DB.some((d) => d.name === initialDrinkName)
      ? [{ name: initialDrinkName, amount: initialMg, category: "This page" }]
      : [];

  const halfLife = halfLifeFor(sensitivity);

  // Pure minute arithmetic from the inputs, so the server and browser render the same result.
  let bed = targetSleep ? toMinutes(targetSleep) : null;
  if (bed !== null && bed < 12 * 60) bed += 24 * 60; // an after-midnight bedtime belongs to tonight
  const drinks: LoggedDrink[] = drinkRows
    .filter((r) => r.time && r.mg > 0)
    .map((r) => ({ mg: r.mg, at: toMinutes(r.time) }));
  const lastDrinkAt = drinks.length ? Math.max(...drinks.map((d) => d.at)) : null;
  const atBed = bed !== null ? Math.round(mgAt(drinks, bed, halfLife)) : null;
  const cutoff = bed !== null && caffeineAmount > 0 ? latestSafeCup(drinks, bed, halfLife, caffeineAmount) : null;
  const state =
    bed === null || caffeineAmount <= 0
      ? "incomplete"
      : cutoff === null
        ? "exhausted"
        : cutoff >= bed
          ? "anytime"
          : cutoff < Math.max(EARLIEST_DRINK, lastDrinkAt ?? 0)
            ? "passed"
            : "ahead";

  const updateRow = (id: string, patch: Partial<DrinkRow>) =>
    setDrinkRows((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const addRow = () =>
    setDrinkRows((rows) => [...rows, { id: `d${Date.now()}`, mg: caffeineAmount || 95, time: "12:00" }]);
  const removeRow = (id: string) => setDrinkRows((rows) => rows.filter((r) => r.id !== id));

  const pickDrink = (name: string) => {
    setSelectedDrink(name);
    const drink = [...extra, ...CAFFEINE_DB].find((d) => d.name === name);
    if (drink) setCaffeineAmount(drink.amount);
  };

  const copyEmbed = () => {
    navigator.clipboard
      .writeText(EMBED_SNIPPET)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => setCopied(false));
  };

  const shareResult = () => {
    if (bed === null) return;
    const summaryText =
      state === "ahead" && cutoff !== null
        ? `My last safe ${caffeineAmount} mg drink for a ${formatClock(bed)} bedtime is ${formatClock(cutoff)} (${halfLife}h half-life).`
        : state === "exhausted"
          ? `Today's drinks already leave ${atBed} mg at my ${formatClock(bed)} bedtime, over the 50 mg sleep line.`
          : `Checked my caffeine half-life cutoff for a ${formatClock(bed)} bedtime (${halfLife}h half-life).`;

    const shareUrl = "https://arccircadian.com/tools/caffeine-calculator";
    const fullText = `${summaryText} Check yours: ${shareUrl}`;
    trackShareResult("caffeine_calculator", summaryText);

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      navigator
        .share({ title: "My Caffeine Cutoff (ARC)", text: summaryText, url: shareUrl })
        .catch(() => {});
      return;
    }

    navigator.clipboard
      .writeText(fullText)
      .then(() => {
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2500);
      })
      .catch(() => setShareCopied(false));
  };

  const cutoffClock = state === "ahead" && cutoff !== null ? formatClock(cutoff) : null;
  const ctaTitle = cutoffClock
    ? `Put your ${cutoffClock} cutoff on your iPhone Lock Screen.`
    : state === "exhausted" || state === "passed"
      ? "Know before your cutoff passes."
      : "Stop guessing your cutoff.";
  const qrHeadline = cutoffClock
    ? `Track your ${cutoffClock} cutoff live`
    : "Track your live caffeine cutoff";
  const qrSubtitle = cutoffClock
    ? "Scan with your iPhone to log drinks in one tap and watch your caffeine decay below 50 mg before bed."
    : "Scan with your iPhone to get a live caffeine countdown that moves with every cup you log.";

  // The answer, as the homepage shows it: a time in large serif figures, or a few words.
  const [clock, period] = cutoffClock ? cutoffClock.split(" ") : [null, null];
  const words =
    state === "incomplete"
      ? "Set a bedtime"
      : state === "anytime"
        ? "Anytime before bed"
        : state === "passed"
          ? "Already passed"
          : state === "exhausted"
            ? "Not tonight"
            : null;

  return (
    <div className="tool-grid">
      <div className="tool-form">
        <div className="field-pair">
          <div className="field">
            <label htmlFor="caffeine-bedtime">Bedtime</label>
            <input
              id="caffeine-bedtime"
              className="input"
              type="time"
              value={targetSleep}
              onChange={(e) => setTargetSleep(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="caffeine-mg">Next drink</label>
            <div className="mg-input">
              <input
                id="caffeine-mg"
                className="input"
                type="number"
                inputMode="numeric"
                min="0"
                value={caffeineAmount || ""}
                onChange={(e) => {
                  setCaffeineAmount(Math.max(0, Number(e.target.value) || 0));
                  setSelectedDrink(CUSTOM);
                }}
                placeholder="100"
              />
              <span aria-hidden="true">mg</span>
            </div>
          </div>
        </div>

        <div className="field">
          <label htmlFor="caffeine-drink">Or pick the drink</label>
          <select id="caffeine-drink" className="input" value={selectedDrink} onChange={(e) => pickDrink(e.target.value)}>
            <option value={CUSTOM}>My own amount ({caffeineAmount || 0} mg)</option>
            {extra.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}, {d.amount} mg
              </option>
            ))}
            {CATEGORIES.map((cat) => (
              <optgroup key={cat} label={cat}>
                {CAFFEINE_DB.filter((d) => d.category === cat).map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}, {d.amount} mg
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <fieldset className="field">
          <legend>How fast you clear caffeine</legend>
          <div className="opts">
            {CAFFEINE_SENSITIVITIES.map((s) => (
              <label className="opt" key={s.id}>
                <input
                  type="radio"
                  name="caffeine-sensitivity"
                  value={s.id}
                  checked={sensitivity === s.id}
                  onChange={() => setSensitivity(s.id)}
                />
                <span>
                  <b>{s.label}</b>
                  <small>{s.halfLife}-hour half-life</small>
                </span>
              </label>
            ))}
          </div>
          <p className="field-hint">Not sure? If an afternoon coffee keeps you up at night, pick Slow.</p>
        </fieldset>

        <fieldset className="field">
          <legend>Drinks so far today</legend>
          <p className="field-hint">Earlier caffeine is still in your system and pulls your cutoff earlier.</p>
          {drinkRows.length > 0 && (
            <div className="drink-row drink-head" aria-hidden="true">
              <span>Caffeine</span>
              <span>Time</span>
            </div>
          )}
          <ul className="drink-rows">
            {drinkRows.map((row, i) => (
              <li key={row.id} className="drink-row">
                <div className="mg-input">
                  <input
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    aria-label={`Drink ${i + 1}, caffeine in mg`}
                    value={row.mg || ""}
                    onChange={(e) => updateRow(row.id, { mg: Math.max(0, Number(e.target.value) || 0) })}
                  />
                  <span aria-hidden="true">mg</span>
                </div>
                <input
                  className="input"
                  type="time"
                  aria-label={`Drink ${i + 1}, time`}
                  value={row.time}
                  onChange={(e) => updateRow(row.id, { time: e.target.value })}
                />
                <button type="button" className="row-del" onClick={() => removeRow(row.id)} aria-label={`Remove drink ${i + 1}`}>
                  <svg viewBox="0 0 14 14" aria-hidden="true">
                    <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="add-link" onClick={addRow}>
            Add a drink
          </button>
        </fieldset>
      </div>

      <div className="tool-result">
        <output className="result" htmlFor="caffeine-bedtime caffeine-mg caffeine-drink" aria-live="polite" data-nosnippet>
          <div className="r-label">
            {state === "exhausted" ? "No drink of this size fits tonight" : `Last safe ${caffeineAmount || ""} mg drink`}
          </div>
          {words ? (
            <div className="r-time is-words">{words}</div>
          ) : (
            <div className="r-time">
              {clock}
              <span>{period}</span>
            </div>
          )}
          <p className="r-line">
            {state === "exhausted"
              ? `Today's drinks already leave about ${atBed} mg at bedtime, so any more caffeine keeps you over the 50 mg line.`
              : state === "passed" && cutoff !== null
                ? cutoff < EARLIEST_DRINK
                  ? `Even first thing this morning, a ${caffeineAmount} mg drink would leave more than 50 mg at bedtime. A smaller drink, or decaf, may still fit.`
                  : `A ${caffeineAmount} mg drink needed to be before ${formatClock(cutoff)}. A smaller drink, or decaf, may still fit.`
                : state === "incomplete"
                  ? "Add a bedtime and the size of your next drink."
                  : "Leaves under 50 mg of caffeine in you at bedtime, counting what you've already had today."}
          </p>
          {atBed !== null && drinks.length > 0 && state !== "exhausted" && (
            <p className="r-compare">
              Today&apos;s drinks alone leave about {atBed} mg at bedtime.
            </p>
          )}
          {bed !== null && (drinks.length > 0 || state === "ahead") && (
            <DecayChart
              drinks={drinks}
              bed={bed}
              halfLife={halfLife}
              nextAt={state === "ahead" ? cutoff : null}
              nextMg={caffeineAmount}
            />
          )}
          {bed !== null && state !== "incomplete" && (
            <div className="r-foot">
              <span>{halfLife}-hour half-life, bedtime {formatClock(bed)}</span>
              <button type="button" className="r-share" onClick={shareResult}>
                {shareCopied ? "Copied the link" : "Share my cutoff"}
              </button>
            </div>
          )}
        </output>

        <div className="tool-cta">
          <p>
            <b>{ctaTitle}</b>{" "}
            {cutoffClock
              ? `It shifts the moment you log an earlier espresso or cold brew. ARC does that math in one tap, shows it as a live countdown, and warns you before a cup costs you tonight's deep sleep.`
              : "ARC does the same math from every drink you log in one tap, moves your last safe coffee the moment you log a cup, and tells you plainly when no cup fits any more."}
          </p>
          <AppStoreButton location="tool_caffeine_calculator" qrHeadline={qrHeadline} qrSubtitle={qrSubtitle} />
        </div>
      </div>

      <div className="tool-more">
        <details className="embed">
          <summary>Embed this calculator on your site</summary>
          <p>Bloggers and health coaches: paste this where you want the calculator to appear.</p>
          <div className="snippet">
            <pre>{EMBED_SNIPPET}</pre>
            <button type="button" onClick={copyEmbed}>
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </details>
      </div>
    </div>
  );
}
