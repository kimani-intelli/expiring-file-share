"use client";

import { useCallback, useRef } from "react";
import { useField } from "./use-field";

/** The field on its own: a page that gathers, or dust where a page used to be. */
export function FileField({
  shows,
  className,
}: {
  shows: "page" | "dust";
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const getTarget = useCallback(
    (width: number, height: number) => ({
      stage: shows === "page" ? 0 : -1,
      spent: 0,
      center: [width / 2, height / 2] as [number, number],
      size: Math.min(height * 0.62, width * 0.82),
      yaw: -0.38,
    }),
    [shows],
  );
  useField(canvasRef, getTarget);

  return <canvas ref={canvasRef} aria-hidden="true" className={`field ${className ?? ""}`} />;
}
