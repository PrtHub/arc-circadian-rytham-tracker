import type { CSSProperties } from "react";

/** CSS custom properties as a style object; React's style type does not list them. */
export const vars = (v: Record<string, string | number>) => v as CSSProperties;
