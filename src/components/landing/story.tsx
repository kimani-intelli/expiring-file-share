"use client";

import { useCallback, useEffect, useRef, type ReactNode, type RefObject } from "react";
import type { ShapeName } from "@/components/field/field";
import { DarkHeader } from "@/components/dark-header";
import { useField, type Target } from "@/components/field/use-field";

const DAY_SECONDS = 24 * 60 * 60;
const PATH: readonly ShapeName[] = ["dust", "page", "address", "dial", "link", "dust"];

/**
 * One field of points that the page scrolls through: a file, its address, its
 * clock, then a broken link. Each child is a chapter and brings in the next shape.
 */
export function Story({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chaptersRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLParagraphElement>(null);
  const goneRef = useRef<HTMLParagraphElement>(null);

  const getTarget = useCallback((width: number, height: number): Target => {
    const chapters = [...(chaptersRef.current?.children ?? [])];
    const boxes = chapters.map((chapter) => chapter.getBoundingClientRect());

    const dawn = getDawn(boxes[3], height);

    // A shape forms while its chapter scrolls into view.
    const stage = boxes
      .slice(1)
      .reduce((sum, box) => sum + smoothstep(0.1, 0.95, 1 - box.top / height), 1 + dawn);
    const spent = getProgress(boxes[2], height);
    const broken = smoothstep(0.08, 0.42, getProgress(boxes[3], height));

    const isWide = width >= 960;
    const shown = clamp(stage - 1);
    return {
      stage,
      spent: stage < 2 ? 0 : spent,
      broken,
      dawn,
      size: isWide
        ? Math.min(height * mix(0.7, 0.66, shown), width * 0.46)
        : Math.min(height * 0.42, width * 0.86),
      center: isWide
        ? [width * 0.72, height * 0.53]
        : [width * 0.5, height * mix(0.73, 0.35, shown)],
      yaw: mix(-0.42, 0, clamp((stage - 1) / 1.2)),
      sway: mix(0.05, 0.3, clamp(stage - 3)),
    };
  }, []);

  const onFrame = useCallback(({ stage, spent, broken, dawn = 0, center, size }: Target) => {
    const clock = clockRef.current;
    const gone = goneRef.current;
    if (!clock || !gone) return;
    const place = `translate(-50%, -50%) translate(${center[0]}px, ${center[1]}px)`;
    clock.style.transform = place;
    clock.style.opacity = String(clamp(1 - Math.abs(stage - 3) * 5));
    clock.style.fontSize = `${size * 0.125}px`;
    clock.textContent = formatClock((1 - spent) * DAY_SECONDS);
    gone.style.transform = `${place} translateY(${size * 0.46}px)`;
    gone.style.opacity = String(clamp((broken - 0.45) * 2.2) * clamp(1 - dawn * 4));
  }, []);

  useField(canvasRef, PATH, getTarget, onFrame);
  useScatter(chaptersRef);

  return (
    <section className="story starts-dark">
      <DarkHeader />
      <div className="story-stage" aria-hidden="true">
        <canvas ref={canvasRef} className="field" />
        <p ref={clockRef} className="story-clock" />
        <p ref={goneRef} className="story-gone">
          This link isn’t available.
        </p>
      </div>
      <div ref={chaptersRef} className="story-chapters">
        {children}
      </div>
    </section>
  );
}

/** Tells each chapter how far its words have come apart, from 0 to 1. */
function useScatter(chaptersRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const chapters = [...(chaptersRef.current?.children ?? [])] as HTMLElement[];
    let request = 0;

    function update() {
      request = 0;
      const height = window.innerHeight;
      chapters.forEach((chapter, index) => {
        const box = chapter.getBoundingClientRect();
        const isOpening = index === 0;
        const arriving = isOpening ? 0 : clamp((box.top / height - 0.08) / 0.5);
        // Chapters let go of their words just before they scroll up.
        const isLast = index === chapters.length - 1;
        const start = isOpening ? 0.98 : isLast ? 2.1 : 1.24;
        const leaving = clamp((start - box.bottom / height) / (isOpening ? 0.27 : 0.46));
        const away = Math.max(arriving, leaving);
        chapter.style.setProperty("--away", away.toFixed(3));
        chapter.dataset.away = String(away === 1);
      });

      // The night turns to paper under the last chapter, so there is no edge.
      const last = chapters.at(-1);
      const section = last?.closest<HTMLElement>(".story");
      if (!last || !section) return;
      const dawn = getDawn(last.getBoundingClientRect(), height);
      section.style.setProperty("--dawn", dawn.toFixed(3));
      document.documentElement.dataset.header = 
        dawn === 1 ? "light" : dawn > 0.5 ? "clear" : "over";
    }
    const schedule = () => (request ||= requestAnimationFrame(update));

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(request);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [chaptersRef]);
}

/** The last stretch of the story, where dark turns to light. */
function getDawn(box: DOMRect | undefined, height: number): number {
  return box ? smoothstep(0, 1, (1.95 - box.bottom / height) / 0.75) : 0;
}

/** How far a pinned chapter has scrolled, from 0 to 1. */
function getProgress(box: DOMRect | undefined, height: number): number {
  return box ? clamp(-box.top / (box.height - height)) : 0;
}

function formatClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return [total / 3600, (total % 3600) / 60, total % 60]
    .map((part) => String(Math.floor(part)).padStart(2, "0"))
    .join(":");
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

function smoothstep(from: number, to: number, value: number): number {
  const amount = clamp((value - from) / (to - from));
  return amount * amount * (3 - 2 * amount);
}
