"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { makeAsk, type AskId, type AskInput } from "./ask";
import { clock, clockText, minutesOf, prefersReducedMotion } from "./clock";
import { ENGINE } from "./generated/engine";
import type { LandingData, Sensitivity } from "./types";
import { vars } from "./vars";

/*
 * A fixed day for the arithmetic, so the server's answer and the browser's are
 * the same: nothing about the cutoff depends on the date, and in mid-July no
 * clock anywhere changes for daylight saving.
 */
const day = (min: number) => new Date(2026, 6, 15, Math.floor(min / 60), min % 60);

interface Cutoff {
  data: LandingData["cutoff"];
  askData: LandingData["ask"];
  bed: string;
  sens: Sensitivity;
  drink: { id: string; name: string; mg: number };
  setBed: (bed: string) => void;
  setSens: (sens: Sensitivity) => void;
  setDrink: (id: string) => void;
  /** What has been asked, in order, and the question just tapped (it animates in). */
  asked: AskId[];
  fresh: AskId | null;
  ask: (id: AskId) => void;
  restart: () => void;
}

const CutoffContext = createContext<Cutoff | null>(null);
const useCutoff = () => {
  const c = useContext(CutoffContext);
  if (!c) throw new Error("useCutoff outside CutoffProvider");
  return c;
};

/** The calculator's inputs, which Ask ARC's answers follow too. */
export function CutoffProvider({
  data,
  ask,
  children,
}: {
  data: LandingData["cutoff"];
  ask: LandingData["ask"];
  children: ReactNode;
}) {
  const [bed, setBedState] = useState("23:00");
  const [sens, setSensState] = useState<Sensitivity>("normal");
  const [drinkId, setDrinkId] = useState(data.defaultDrink);
  const [asked, setAsked] = useState<AskId[]>(["how"]);
  const [fresh, setFresh] = useState<AskId | null>(null);
  const drink = data.drinks.find((d) => d.id === drinkId) ?? data.drinks[0];

  /* A changed input redraws the thread in place; only a tapped question animates in. */
  const value: Cutoff = {
    data,
    askData: ask,
    bed,
    sens,
    drink,
    setBed: (v) => {
      setBedState(v);
      setFresh(null);
    },
    setSens: (v) => {
      setSensState(v);
      setFresh(null);
    },
    setDrink: (v) => {
      setDrinkId(v);
      setFresh(null);
    },
    asked,
    fresh,
    ask: (id) => {
      setAsked((a) => [...a, id]);
      setFresh(id);
    },
    restart: () => {
      setAsked(["how"]);
      setFresh("how");
    },
  };
  return <CutoffContext.Provider value={value}>{children}</CutoffContext.Provider>;
}

export function CutoffForm() {
  const { data, bed, sens, drink, setBed, setSens, setDrink } = useCutoff();
  return (
    <form className="calc" id="calc" noValidate onSubmit={(e) => e.preventDefault()}>
      <div className="field">
        <label htmlFor="bed">Bedtime</label>
        <select id="bed" name="bed" value={bed} onChange={(e) => setBed(e.target.value)}>
          {["21:00", "21:30", "22:00", "22:30", "23:00", "23:30", "00:00", "00:30", "01:00", "01:30", "02:00"].map((v) => (
            <option key={v} value={v}>
              {clockText(minutesOf(v))}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="field">
        <legend>{data.question}</legend>
        <div className="opts">
          {data.sensitivity.map((o) => (
            <label className="opt" key={o.id}>
              <input type="radio" name="sens" value={o.id} checked={sens === o.id} onChange={() => setSens(o.id)} />
              <span>
                <b>{o.label}</b>
                <small>{o.sub}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="drink">Your next drink</label>
        <select id="drink" name="drink" value={drink.id} onChange={(e) => setDrink(e.target.value)}>
          {data.drinks.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} · {d.mg} mg
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}

/** The last safe time for the drink, and its caffeine falling to the bedtime budget. */
export function CutoffResult() {
  const { data, bed, sens, drink } = useCutoff();
  const r = ENGINE.cutoff.computeCutoff({ bedtime: bed, sensitivity: sens, entries: [], nextDoseMg: drink.mg, now: day(12 * 60) });
  const name = drink.name.toLowerCase();
  const bedClock = minutesOf(bed);

  if (r.exhausted) {
    return (
      <output className="result" htmlFor="bed drink" aria-live="polite">
        <div className="r-label">{data.label}</div>
        <div className="r-time">None</div>
        <p className="r-line">A {name} is too much caffeine to clear by bedtime at any hour of the day. Try a smaller drink.</p>
      </output>
    );
  }

  const halfLife = data.halfLife[sens];
  const c = clock(r.minutes);
  const bedMin = bedClock < r.minutes ? bedClock + 1440 : bedClock;
  const leftAtBed = drink.mg * Math.pow(0.5, (bedMin - r.minutes) / 60 / halfLife);
  const later = r.minutes + 120;
  const still = Math.round(drink.mg * Math.pow(0.5, (bedMin - later) / 60 / halfLife));
  return (
    <output className="result" htmlFor="bed drink" aria-live="polite">
      <div className="r-label">{data.label}</div>
      <div className="r-time">
        {c.time}
        <span>{c.suffix}</span>
      </div>
      <p className="r-line">
        {leftAtBed < data.targetMg - 1
          ? `A ${name} (${drink.mg} mg) is small enough to have up to an hour before bed, ${clockText(bedClock)}.`
          : `A ${name} (${drink.mg} mg) then leaves ${data.targetMg} mg or less in you at bedtime, ${clockText(bedClock)}.`}
      </p>
      <Curve dose={drink.mg} cutMin={r.minutes} bedMin={bedMin} halfLife={halfLife} target={data.targetMg} />
      <p className="r-compare">
        {bedMin - later >= 60 && leftAtBed >= data.targetMg - 1
          ? `Had at ${clockText(later)}, the same drink would still leave ${still} mg in you at bedtime.`
          : ""}
      </p>
    </output>
  );
}

function Curve({ dose, cutMin, bedMin, halfLife, target }: { dose: number; cutMin: number; bedMin: number; halfLife: number; target: number }) {
  const top = 28;
  const bottom = 176;
  const left = 6;
  const right = 594;
  const start = cutMin - 45;
  const end = bedMin + 75;
  const maxMg = Math.max(dose * 1.08, target * 1.9);
  const x = (m: number) => left + ((m - start) / (end - start)) * (right - left);
  const y = (mg: number) => bottom - (mg / maxMg) * (bottom - top);
  const mgAt = (m: number) => (m < cutMin ? 0 : dose * Math.pow(0.5, (m - cutMin) / 60 / halfLife));
  let d = `M ${x(start).toFixed(1)} ${y(0).toFixed(1)} L ${x(cutMin).toFixed(1)} ${y(0).toFixed(1)}`;
  for (let m = cutMin; m <= end; m += 5) d += ` L ${x(m).toFixed(1)} ${y(mgAt(m)).toFixed(1)}`;
  return (
    <svg className="r-curve" viewBox="0 0 600 210" role="img" aria-label="Caffeine left in you from the cutoff to bedtime">
      <defs>
        <linearGradient id="rc-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE0A8" stopOpacity=".34" />
          <stop offset="1" stopColor="#FFE0A8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={left} x2={right} y1={bottom} y2={bottom} stroke="#AFC6D6" strokeOpacity=".35" strokeWidth="1" />
      <path d={`${d} L ${x(end).toFixed(1)} ${bottom} L ${x(start).toFixed(1)} ${bottom} Z`} fill="url(#rc-fill)" />
      <path d={d} fill="none" stroke="#FFE0A8" strokeWidth="2.6" strokeLinejoin="round" />
      {/* The bedtime budget, and bedtime itself. */}
      <line x1={left} x2={right} y1={y(target)} y2={y(target)} stroke="#AFC6D6" strokeDasharray="5 5" strokeOpacity=".7" />
      <text x={right} y={y(target) - 8} textAnchor="end" fill="#AFC6D6" fontSize="13">
        {target} mg
      </text>
      <line x1={x(bedMin)} x2={x(bedMin)} y1={top - 6} y2={bottom} stroke="#F6FAFD" strokeOpacity=".45" strokeDasharray="2 4" />
      <text x={x(bedMin)} y={top - 12} textAnchor="middle" fill="#F6FAFD" fontSize="13">
        Bed {clockText(bedMin)}
      </text>
      <circle cx={x(cutMin)} cy={y(dose)} r="5" fill="#FFE0A8" />
      <text x={x(cutMin) + 10} y={y(dose) - 10} fill="#FFE0A8" fontSize="13">
        {dose} mg at {clockText(cutMin)}
      </text>
      <text x={x(cutMin)} y={bottom + 22} textAnchor="middle" fill="#AFC6D6" fontSize="12">
        {clockText(cutMin)}
      </text>
    </svg>
  );
}

/* ── Ask ARC: the sheet inside the phone, its thread and chips handed to these by AppScreen's slots ── */

/** The app's answers are locale strings whose one markup is <b> around the key figure. */
function rich(s: string): ReactNode {
  return s.split(/(<b>[\s\S]*?<\/b>)/).map((part, i) => (part.startsWith("<b>") ? <b key={i}>{part.slice(3, -4)}</b> : part));
}

function useAsk() {
  const c = useCutoff();
  const { T, action, now } = c.askData;
  const engine = useMemo(() => makeAsk(ENGINE, T, clockText), [T]);
  const input: AskInput = { bed: c.bed, sens: c.sens, dose: c.drink.mg, now: day(now), action };
  return { ...c, engine, input, next: engine.offered(c.asked) };
}

type SlotProps = { className?: string; style?: CSSProperties };

export function AskThread(props: SlotProps) {
  const { engine, input, asked, fresh, askData } = useAsk();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (fresh && el) el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [asked, fresh]);
  const fg = { color: askData.fg };
  return (
    <div {...props} ref={ref}>
      {asked.map((id, n) => (
        <div className={`ll-aturn${id === fresh && n === asked.length - 1 ? " ask-new" : ""}`} style={fg} key={`${n}-${id}`}>
          <div className="ll-aq" style={fg}>
            {rich(engine.question(id, input))}
          </div>
          {engine.answer(id, input).map((a, i) => (
            <div className="ll-aa" style={id === fresh ? { ...fg, ...vars({ "--d": `${0.38 + i * 0.42}s` }) } : fg} key={i}>
              {rich(a)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function AskNext({ children, ...props }: SlotProps & { children?: ReactNode }) {
  const { next } = useAsk();
  return (
    <div {...props} hidden={!next.length}>
      {children}
    </div>
  );
}

export function AskChips(props: SlotProps) {
  const { engine, input, next, ask, askData } = useAsk();
  return (
    <div {...props} hidden={!next.length}>
      {next.map((id) => (
        <button className="ll-achip" style={{ color: askData.fg }} type="button" key={id} onClick={() => ask(id)}>
          {rich(engine.question(id, input))}
        </button>
      ))}
    </div>
  );
}

/** Done closes the sheet in the app; here it starts the conversation again. */
export function AskDone({ children, className }: SlotProps & { children?: ReactNode }) {
  const { restart } = useCutoff();
  return (
    <button className={className} type="button" onClick={restart}>
      {children}
    </button>
  );
}
