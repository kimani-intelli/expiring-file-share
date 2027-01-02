"use client";

import { useLayoutEffect } from "react";

/**
 * Keeps the header light on dark while a dark page is showing. Next.js keeps
 * the last page in the document after leaving it, so this has to be undone.
 */
export function DarkHeader() {
  useLayoutEffect(() => {
    document.documentElement.dataset.header = "dark";
    return () => {
      document.documentElement.dataset.header = "light";
    };
  }, []);
  return null;
}
