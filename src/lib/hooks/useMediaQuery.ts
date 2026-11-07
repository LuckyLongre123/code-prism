"use client";

import { useSyncExternalStore } from "react";

/**
 * Custom hook to track CSS media query matching state using React's useSyncExternalStore.
 * Safe for SSR (defaults to true for desktop queries, e.g. min-width).
 */
export function useMediaQuery(query: string, serverDefault = true): boolean {
  return useSyncExternalStore(
    (callback) => {
      if (typeof window === "undefined") {
        return () => {};
      }
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener("change", callback);
      return () => {
        mediaQueryList.removeEventListener("change", callback);
      };
    },
    () =>
      typeof window !== "undefined"
        ? window.matchMedia(query).matches
        : serverDefault,
    () => serverDefault,
  );
}
