"use client";

import { useSyncExternalStore } from "react";

// Phones, and tablets held upright: screens taller than (or about as tall as) they are wide.
// Pages switch to a stacked layout for these. (Matches the tall rule in HomeHero.)
export const TALL_QUERY = "(max-aspect-ratio: 23/20)";

/** Phones: narrow enough that side-by-side layouts need to stack. */
export const NARROW_QUERY = "(max-width: 639px)";

/** Whether a media query matches. Always false while rendering on the server. */
export function useMedia(query: string) {
  return useSyncExternalStore(
    (fn) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", fn);
      return () => m.removeEventListener("change", fn);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True on tall screens. */
export const useTall = () => useMedia(TALL_QUERY);
/** True on phone-width screens. */
export const useNarrow = () => useMedia(NARROW_QUERY);
