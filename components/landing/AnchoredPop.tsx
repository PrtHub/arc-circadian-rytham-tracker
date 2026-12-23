"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * A pop-out card centred on the element of its phone that it lifts out, as the
 * store generator's fit pass places it. Measured in layout pixels (offsets ignore
 * the phone's tilt), so the card sits over its element however the text above it wraps.
 */
export function AnchoredPop({
  anchor,
  nudge = 0,
  style,
  children,
}: {
  anchor: string;
  nudge?: number;
  style: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState<string>();

  useEffect(() => {
    const pop = ref.current;
    const device = pop?.parentElement;
    const phone = device?.querySelector<HTMLElement>(".phone");
    if (!pop || !device || !phone) return;
    const place = () => {
      const target = phone.querySelector<HTMLElement>(anchor);
      if (!target || !phone.offsetHeight) return;
      let y = 0;
      for (let n: HTMLElement | null = target; n && n !== device; n = n.offsetParent as HTMLElement | null) {
        y += n.offsetTop;
      }
      setTop(`${y + target.offsetHeight / 2 - pop.offsetHeight / 2 + nudge * phone.offsetHeight}px`);
    };
    place();
    let live = true;
    document.fonts?.ready.then(() => live && place());
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    window.addEventListener("resize", onResize);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, [anchor, nudge]);

  return (
    <div ref={ref} className="pop" style={top ? { ...style, top } : style}>
      {children}
    </div>
  );
}
