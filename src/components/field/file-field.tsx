"use client";

import { useCallback, useRef } from "react";
import type { ShapeName } from "./field";
import { useField } from "./use-field";

// Outside the component, so the field keeps running between renders.
const PAGE_PATH: readonly ShapeName[] = ["dust", "page", "link"];
const LINK_PATH: readonly ShapeName[] = ["dust", "link"];

/** A page that wears away as its time is spent, then a link that breaks. */
export function FileField({
  spent = 0,
  formed = 1,
  isGone = false,
  className,
}: {
  spent?: number;
  /** How much of the page has come together, from 0 to 1. */
  formed?: number;
  isGone?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const getTarget = useCallback(
    (width: number, height: number) => ({
      stage: isGone ? 2 : formed,
      spent,
      broken: isGone ? 1 : 0,
      center: [width / 2, height / 2] as [number, number],
      size: isGone
        ? Math.min(height * 0.95, width * 0.74)
        : Math.min(height * 0.8, width * 0.9),
      yaw: isGone ? 0.1 : -0.38,
      sway: isGone ? 0.28 : 0.06,
    }),
    [spent, formed, isGone],
  );
  useField(canvasRef, PAGE_PATH, getTarget);

  return <canvas ref={canvasRef} aria-hidden="true" className={`field ${className ?? ""}`} />;
}

/** A link that forms and then snaps. */
export function BrokenLinkField({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const getTarget = useCallback(
    (width: number, height: number) => ({
      stage: 1,
      spent: 0,
      broken: 1,
      center: [width / 2, height / 2] as [number, number],
      size: Math.min(height * 0.95, width * 0.74),
      yaw: 0.1,
      sway: 0.28,
    }),
    [],
  );
  useField(canvasRef, LINK_PATH, getTarget);

  return <canvas ref={canvasRef} aria-hidden="true" className={`field ${className ?? ""}`} />;
}
