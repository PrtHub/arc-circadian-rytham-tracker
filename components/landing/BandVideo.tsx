"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./clock";

/** The App Store header film, muted, playing only while it is on screen. */
export function BandVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.45) {
          if (v.preload !== "auto") v.preload = "auto";
          v.play()?.catch(() => {});
        } else if (!v.paused) {
          v.pause();
        }
      },
      { threshold: [0, 0.45] },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      className="band-video"
      muted
      playsInline
      loop
      preload="none"
      width={1920}
      height={822}
      poster="/media/arc-header.webp"
      aria-hidden="true"
    >
      <source src="/media/arc-header.mp4" type="video/mp4" />
    </video>
  );
}
