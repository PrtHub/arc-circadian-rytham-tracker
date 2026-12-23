"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import type { Sky } from "./types";
import { vars } from "./vars";

export interface Step {
  id: string;
  time: string;
  label: string;
  title: string;
  line: string;
  more?: { href: string; text: string };
  sky: Sky;
}

const NIGHT = "#070A18";

const rgb = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: string, b: string, t: number) => {
  const x = rgb(a);
  const y = rgb(b);
  return `rgb(${x.map((v, k) => Math.round(v + (y[k] - v) * t)).join(",")})`;
};

/**
 * The day as one story. On a desktop the steps scroll on the left while one
 * phone stays pinned on the right: the step in the middle of the screen picks
 * the phone, and the sky behind blends from step to step with the scroll. On a
 * phone everything is one column and each screen simply follows its step
 * (`--rd` is a step's grid row on a desktop, `--rm` its row in one column).
 */
export function DayStory({ steps, phones, heading }: { steps: Step[]; phones: ReactNode[]; heading: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(0);

  useEffect(() => {
    const sec = section.current;
    const top = head.current;
    if (!sec || !top) return;
    const stepEls = Array.from(sec.querySelectorAll<HTMLElement>(".step"));
    /* The heading sits under the night the hero fades into; each step brings its own sky; the night closes the section. */
    const skies: { el?: HTMLElement; zen: string; hor: string }[] = [
      { el: top, zen: NIGHT, hor: "#0B1026" },
      ...stepEls.map((el, i) => ({ el, ...steps[i].sky })),
      { zen: NIGHT, hor: NIGHT },
    ];
    let frame = 0;
    const tick = () => {
      frame = 0;
      const mid = window.innerHeight / 2;
      let pick = 0;
      stepEls.forEach((el, i) => {
        if (el.getBoundingClientRect().top < mid) pick = i;
      });
      setOn(pick);
      /* Each sky's centre on screen; the last is half a screen above the section's end. */
      const c = skies.map((k) => {
        if (!k.el) return sec.getBoundingClientRect().bottom - mid;
        const r = k.el.getBoundingClientRect();
        return r.top + r.height / 2;
      });
      let a = 0;
      let t = 0;
      if (mid >= c[c.length - 1]) a = c.length - 1;
      else if (mid > c[0]) {
        while (a < c.length - 2 && mid >= c[a + 1]) a++;
        t = (mid - c[a]) / (c[a + 1] - c[a]);
      }
      const b = Math.min(a + 1, skies.length - 1);
      sec.style.setProperty("--d-zen", mix(skies[a].zen, skies[b].zen, t));
      sec.style.setProperty("--d-hor", mix(skies[a].hor, skies[b].hor, t));
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [steps]);

  return (
    <section className="day" id="day" aria-labelledby="day-title" ref={section}>
      <div className="day-sky" aria-hidden="true" />
      <div className="wrap day-head" ref={head}>
        <div className="sec-head">{heading}</div>
      </div>
      <div className="wrap story" style={vars({ "--rows": steps.length })}>
        {steps.map((s, i) => (
          <Fragment key={s.id}>
            <article className={`step${on === i ? " is-on" : ""}`} style={vars({ "--rd": i + 1, "--rm": 2 * i + 1 })}>
              <p className="step-when">
                <time>{s.time}</time>
                <span>{s.label}</span>
              </p>
              <h3>{s.title}</h3>
              <p className="step-line">{s.line}</p>
              {s.more && (
                <a className="more" href={s.more.href}>
                  {s.more.text} <span aria-hidden="true">↓</span>
                </a>
              )}
            </article>
            <figure
              className={`story-phone${on === i ? " is-on" : ""}`}
              style={vars({ "--rm": 2 * i + 2 })}
              role="img"
              aria-label={`ARC at ${s.time}: ${s.label}`}
            >
              {phones[i]}
            </figure>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
