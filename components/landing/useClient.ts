"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * A value only the visitor's browser knows (their clock, their date), read
 * without a mismatch: the server's render and hydration use `server`, and the
 * browser's own value follows straight after. `get` must return a primitive.
 */
export function useClient<T extends string | number | boolean | null>(get: () => T, server: T): T {
  return useSyncExternalStore(never, get, () => server);
}
