"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "./clock";
import type { LandingData } from "./types";

interface Film {
  open: () => void;
  /** The dialog hands over how to open it; null when it unmounts. */
  register: (open: (() => void) | null) => void;
}
const FilmContext = createContext<Film>({ open: () => {}, register: () => {} });

/** Lets the hero's button and the header's link open the one film dialog. */
export function FilmProvider({ children }: { children: ReactNode }) {
  const opener = useRef<(() => void) | null>(null);
  const film = useMemo<Film>(
    () => ({
      open: () => opener.current?.(),
      register: (open) => {
        opener.current = open;
      },
    }),
    [],
  );
  return <FilmContext.Provider value={film}>{children}</FilmContext.Provider>;
}

export function FilmButton({ seconds }: { seconds: number }) {
  const film = useContext(FilmContext);
  return (
    <button className="btn-film" type="button" onClick={film.open}>
      <span className="btn-film-play">
        <svg viewBox="0 0 14 14" aria-hidden="true">
          <path d="M3 1.6v10.8L12.4 7z" fill="currentColor" />
        </svg>
      </span>
      Watch the film <span className="btn-film-len">0:{seconds}</span>
    </button>
  );
}

export function FilmLink({ children }: { children: ReactNode }) {
  const film = useContext(FilmContext);
  return (
    <a
      href="#film"
      onClick={(e) => {
        e.preventDefault();
        film.open();
      }}
    >
      {children}
    </a>
  );
}

const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

function play(video: HTMLVideoElement) {
  video.play()?.catch(() => {});
}

/**
 * The App Store app preview in a dialog, with its title cards as chapters.
 * Opening it is asking for it, so it starts from the top with its score on;
 * closing it (the button, Esc, or a click outside) stops it.
 */
export function FilmDialog({ film }: { film: LandingData["film"] }) {
  const { register } = useContext(FilmContext);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);
  const [time, setTime] = useState(0);
  const seconds = Math.round(film.duration);

  useEffect(() => {
    register(() => {
      const dlg = dialog.current;
      const v = video.current;
      if (!dlg || !v || dlg.open || !dlg.showModal) return;
      const reduce = prefersReducedMotion();
      dlg.showModal();
      v.preload = "auto";
      v.currentTime = 0;
      v.muted = reduce;
      setSound(!reduce);
      if (!reduce) play(v);
    });
    return () => register(null);
  }, [register]);

  /* While it plays, the chapter playing fills its line. */
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let frame = 0;
    const mark = () => {
      setTime(v.currentTime);
      if (!v.paused) frame = requestAnimationFrame(mark);
    };
    const onPlay = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(mark);
    };
    v.addEventListener("play", onPlay);
    v.addEventListener("seeked", mark);
    v.addEventListener("pause", mark);
    return () => {
      cancelAnimationFrame(frame);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("seeked", mark);
      v.removeEventListener("pause", mark);
    };
  }, []);

  const toggleSound = () => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    setSound(!v.muted);
    if (!v.muted) {
      v.preload = "auto";
      play(v);
    }
  };

  return (
    <dialog
      className="film-dialog"
      id="film"
      aria-labelledby="film-title"
      ref={dialog}
      onClose={() => video.current?.pause()}
      onClick={(e) => {
        /* The dialog's own padding is part of it; only a click on the backdrop closes it. */
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.currentTarget.close();
      }}
    >
      <div className="film-grid">
        <div className="film-copy">
          <div className="sec-head">
            <h2 id="film-title">One day, in {seconds} seconds.</h2>
            <p>The same Bear’s day, the way it plays out on the phone. Pick a moment to jump to it.</p>
          </div>
          <ol className="chapters" aria-label="Moments in the film">
            {film.chapters.map((c) => {
              const isOn = time >= c.start && time < c.end;
              return (
                <li key={c.start}>
                  <button
                    className={`chapter${isOn ? " is-on" : ""}`}
                    type="button"
                    aria-current={isOn ? "true" : "false"}
                    onClick={() => {
                      const v = video.current;
                      if (!v) return;
                      v.currentTime = c.start + 0.05;
                      v.preload = "auto";
                      play(v);
                    }}
                  >
                    <span className="chapter-at">{mmss(c.start)}</span>
                    <span className="chapter-title">{c.title}</span>
                    <span className="chapter-bar" aria-hidden="true">
                      <span
                        style={{
                          width: isOn ? `${Math.min(100, ((time - c.start) / (c.end - c.start)) * 100).toFixed(1)}%` : 0,
                        }}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <figure className="film-stage">
          <div className="device film-device">
            <div className="phone">
              <video
                ref={video}
                className="film-video"
                muted
                loop
                playsInline
                preload="none"
                width={film.width}
                height={film.height}
                poster="/media/arc-day.webp"
                aria-label={film.label}
                onClick={(e) => {
                  const v = e.currentTarget;
                  if (v.paused) play(v);
                  else v.pause();
                }}
              >
                <source src="/media/arc-day.mp4" type="video/mp4" />
              </video>
            </div>
          </div>
          <button className="film-sound" type="button" aria-pressed={sound} onClick={toggleSound}>
            <svg className="off" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 6v4h2.5l3.5 3V3L5 6z" />
              <path d="M11 6l3 4M14 6l-3 4" />
            </svg>
            <svg className="on" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 6v4h2.5l3.5 3V3L5 6z" />
              <path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.6a6 6 0 0 1 0 8.8" />
            </svg>
            <span className="film-sound-label">{sound ? "Sound off" : "Sound on"}</span>
          </button>
        </figure>
      </div>
      <button className="film-close" type="button" aria-label="Close the film" onClick={() => dialog.current?.close()}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </dialog>
  );
}
