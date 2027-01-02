"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useField, type Target } from "@/components/field/use-field";

const DAY_SECONDS = 24 * 60 * 60;

/**
 * One field of points that the page scrolls through: a file, its address, its
 * clock, then nothing. Each child is a chapter and brings in the next shape.
 */
export function Story({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chaptersRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLParagraphElement>(null);
  const goneRef = useRef<HTMLParagraphElement>(null);

  const getTarget = useCallback((width: number, height: number): Target => {
    const chapters = [...(chaptersRef.current?.children ?? [])];
    const boxes = chapters.map((chapter) => chapter.getBoundingClientRect());

    // A shape forms while its chapter scrolls into view.
    const stage = boxes
      .slice(1)
      .reduce((sum, box) => sum + smoothstep(0.1, 0.95, 1 - box.top / height), 0);
    const clock = boxes[2];
    const spent = clock ? clamp(-clock.top / (clock.height - height)) : 0;

    const isWide = width >= 960;
    const shown = clamp(stage);
    return {
      stage,
      spent,
      size: isWide
        ? Math.min(height * mix(0.7, 0.66, shown), width * 0.46)
        : Math.min(height * 0.42, width * 0.86),
      center: isWide
        ? [width * 0.72, height * 0.53]
        : [width * 0.5, height * mix(0.73, 0.35, shown)],
      yaw: mix(-0.42, 0, clamp(stage / 1.2)),
    };
  }, []);

  const onFrame = useCallback(({ stage, spent, center, size }: Target) => {
    const clock = clockRef.current;
    const gone = goneRef.current;
    if (!clock || !gone) return;
    const place = `translate(-50%, -50%) translate(${center[0]}px, ${center[1]}px)`;
    clock.style.transform = place;
    clock.style.opacity = String(clamp(1 - Math.abs(stage - 2) * 5));
    clock.style.fontSize = `${size * 0.125}px`;
    clock.textContent = formatClock((1 - spent) * DAY_SECONDS);
    gone.style.transform = place;
    gone.style.opacity = String(clamp((stage - 2.75) * 5));
  }, []);

  useField(canvasRef, getTarget, onFrame);

  // The header is light text while it sits on the dark part of the page.
  useEffect(() => {
    const section = chaptersRef.current?.parentElement;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        document.documentElement.dataset.header = entry.isIntersecting ? "dark" : "light";
      },
      // 72px is the height of the header.
      { rootMargin: "-72px 0px 0px 0px" },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      delete document.documentElement.dataset.header;
    };
  }, []);

  return (
    <section className="story">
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
