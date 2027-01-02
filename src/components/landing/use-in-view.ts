"use client";

import { useEffect, type RefObject } from "react";

/** Calls back once, the first time the element is properly on screen. */
export function useOnceInView(
  ref: RefObject<HTMLElement | null>,
  onEnter: () => void,
  threshold = 0.5,
) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        onEnter();
      },
      { threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, onEnter, threshold]);
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
