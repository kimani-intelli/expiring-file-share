"use client";

import { useCallback, useRef } from "react";
import type { ShapeName } from "@/components/field/field";
import { useField, type Target } from "@/components/field/use-field";
import { formatClock } from "@/lib/clock";
import type { ShareLink } from "@/lib/links";
import { getShareLeft } from "@/lib/time-left";

const PATH: readonly ShapeName[] = ["dust", "page", "dial", "link"];
const PAGE = 1;
const DIAL = 2;
const LINK = 3;

/**
 * Shows what is happening: a page that gathers during an upload, a clock for the
 * next link to expire, and a link that snaps when one is turned off.
 */
export function FilesField({
  nextLink,
  progress,
  isOver,
  isSnapping,
}: {
  nextLink: ShareLink | null;
  /** How much of an upload is done, or null when there is none. */
  progress: number | null;
  isOver: boolean;
  isSnapping: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clockRef = useRef<HTMLParagraphElement>(null);

  const getTarget = useCallback(
    (width: number, height: number): Target => {
      const isPage = progress !== null || isOver || (!nextLink && !isSnapping);
      return {
        stage:
          progress !== null
            ? 0.1 + progress * 0.9
            : isPage
              ? PAGE
              : isSnapping
                ? LINK
                : DIAL,
        spent:
          isPage || !nextLink
            ? 0
            : 1 - getShareLeft(nextLink.createdAt, nextLink.expiresAt, new Date()),
        broken: isSnapping ? 1 : 0,
        center: [width / 2, height / 2],
        size: Math.min(height * (isPage ? 0.84 : 0.94), width * 0.92),
        yaw: isPage ? -0.38 : 0,
        sway: isSnapping ? 0.2 : isPage ? 0.06 : 0.16,
      };
    },
    [nextLink, progress, isOver, isSnapping],
  );

  const onFrame = useCallback(
    ({ stage, size }: Target) => {
      const clock = clockRef.current;
      if (!clock) return;
      const text = nextLink ? formatClock(nextLink.expiresAt.getTime() - Date.now()) : "";
      if (clock.textContent !== text) clock.textContent = text;
      clock.style.fontSize = `${size * (text.length > 8 ? 0.088 : 0.125)}px`;
      clock.style.opacity = String(Math.max(0, 1 - Math.abs(stage - DIAL) * 5));
    },
    [nextLink],
  );

  useField(canvasRef, PATH, getTarget, onFrame);

  return (
    <div aria-hidden="true" className="files-field">
      <canvas ref={canvasRef} className="field" />
      <p ref={clockRef} className="files-clock" />
    </div>
  );
}
