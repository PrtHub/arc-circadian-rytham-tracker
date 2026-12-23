import { createElement, type ReactNode } from "react";
import type { ScreenNode } from "./types";

/**
 * Replaces an element of a screen, picked by one of its classes. It gets the
 * element's props and its children, already rendered.
 */
export type Slot = (props: Record<string, unknown>, children: ReactNode[]) => ReactNode;

/**
 * An app screen from ./generated/screens, as React elements.
 *
 * The screens are the App Store generator's own (the same markup as the store
 * screenshots), turned into element trees by the build, so the phones on the
 * page are the app's screens and never a hand-made copy of them. `slots` hands
 * an element over to a component, which is how Ask ARC's thread comes alive.
 */
export function AppScreen({ node, slots }: { node: ScreenNode; slots?: Record<string, Slot> }) {
  return <>{render(node, slots)}</>;
}

function render(node: ScreenNode, slots?: Record<string, Slot>): ReactNode {
  if (typeof node === "string") return node;
  const [tag, props, ...kids] = node;
  const children = kids.map((k) => render(k, slots));
  if (slots && props && typeof props.className === "string") {
    for (const cls of props.className.split(" ")) {
      const slot = slots[cls];
      if (slot) return slot(props, children);
    }
  }
  return createElement(tag, props, ...children);
}
