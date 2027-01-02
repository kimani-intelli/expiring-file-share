"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ShapeName } from "./field";
import { useField, type Target } from "./use-field";

const PATH: readonly ShapeName[] = ["dust", "page", "address", "dial", "link"];
/** There and back, so each shape always turns into its neighbor. */
const STOPS = [1, 2, 3, 4, 3, 2];
const STOP_MS = 4600;

/** The field on its own, moving from one shape to the next. */
export function MorphingField({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stop, setStop] = useState(0);
  const stage = STOPS[stop % STOPS.length];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setStop((current) => current + 1), STOP_MS);
    return () => clearInterval(timer);
  }, []);

  const getTarget = useCallback(
    (width: number, height: number): Target => {
      const isWide = width >= 960;
      return {
        stage,
        spent: stage === 3 ? 0.35 : 0,
        broken: stage === 4 ? 1 : 0,
        center: isWide ? [width * 0.7, height * 0.53] : [width * 0.5, height * 0.23],
        size: isWide
          ? Math.min(height * 0.66, width * 0.44)
          : Math.min(height * 0.25, width * 0.7),
        yaw: stage === 1 ? -0.42 : 0,
        sway: stage === 4 ? 0.28 : 0.08,
      };
    },
    [stage],
  );
  useField(canvasRef, PATH, getTarget);

  return <canvas ref={canvasRef} aria-hidden="true" className={`field ${className ?? ""}`} />;
}
