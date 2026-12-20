"use client";

import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * useReducedMotion
 *
 * Returns `true` when the user's OS/browser preference is set to
 * `prefers-reduced-motion: reduce`.
 *
 * The hook reacts to changes made **while the component is mounted** —
 * e.g. the user toggling the system setting mid-session — by listening to
 * the MediaQueryList `change` event and cleaning up the listener on unmount.
 *
 * SSR-safe: defaults to `false` on the server where `window` is unavailable.
 */
export function useReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mql = window.matchMedia(QUERY);

    const handler = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };

    // Use the modern addEventListener API; fall back to the deprecated
    // addListener for browsers that don't support it yet.
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", handler);
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (mql as any).addListener(handler);
    }

    // Sync immediately in case the preference changed between render and effect.
    setReducedMotion(mql.matches);

    return () => {
      if (typeof mql.removeEventListener === "function") {
        mql.removeEventListener("change", handler);
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (mql as any).removeListener(handler);
      }
    };
  }, []);

  return reducedMotion;
}
