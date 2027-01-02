"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 10_000;

// One shared clock, so every countdown on the page changes together.
let now = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function tick() {
  now = Date.now();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  timer ??= setInterval(tick, TICK_MS);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(timer);
    timer = undefined;
    now = 0;
  };
}

function getNow() {
  now ||= Date.now();
  return now;
}

/** The current time, or null while the page is still being rendered on the server. */
export function useNow(): Date | null {
  const time = useSyncExternalStore(subscribe, getNow, () => null);
  return time === null ? null : new Date(time);
}
