"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { createDust, getLastGrain, isMoving, type Dust } from "@/lib/viewer/dust";
import type { Ending } from "@/lib/viewer/fall";

/** The longest to wait for a second or third page before starting. */
const MOST_WAIT_MS = 1500;

/**
 * Runs the dust over the pages of an open file. It takes the place of the real
 * pages while they move, and gets out of the way when they are still.
 */
export function useDust({
  rootRef,
  canvasRef,
  getEnding,
  from,
  onStart,
}: {
  rootRef: RefObject<HTMLElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  getEnding: () => Ending;
  /** Where the grains start from: the picture on the page before this one. */
  from: DOMRect | null;
  /** Called when there is something to look at. It can be called again. */
  onStart: () => void;
}) {
  const dust = useRef<Dust | null>(null);
  const waiting = useRef(new Set<HTMLCanvasElement>());
  const openedAt = useRef<number | null>(null);
  const readyAt = useRef<number | null>(null);
  const isFrozen = useRef(false);

  useEffect(() => {
    const root = rootRef.current!;
    const canvas = canvasRef.current!;
    const pages = waiting.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    dust.current = createDust(canvas);
    if (!dust.current) return;
    pages.forEach((page) => dust.current!.add(page));
    // The real pages stay hidden until the dust has settled into them.
    root.dataset.dust = "true";

    let request = 0;
    let isShown = false;
    let clearIn = 0;
    function frame() {
      request = requestAnimationFrame(frame);
      const now = performance.now();
      if (openedAt.current === null && readyAt.current !== null) {
        if (!hasPagesInView(root) && now - readyAt.current < MOST_WAIT_MS) return;
        openedAt.current = now;
        onStart();
      }
      const ending = getEnding();
      const times = { now, openedAt: openedAt.current, ...ending };
      const shouldShow =
        openedAt.current !== null && isMoving(times) && now < getLastGrain(ending);
      if (shouldShow) {
        const next = root.querySelector(".gone-field")?.getBoundingClientRect();
        dust.current!.draw({
          ...times,
          top: root.querySelector(".viewer-bar")?.getBoundingClientRect().bottom ?? 0,
          from: getPictureBox(from),
          to: next
            ? [next.x + next.width / 2, next.y + next.height / 2, next.height * 0.42]
            : [window.innerWidth / 2, window.innerHeight * 0.36, window.innerHeight * 0.2],
        });
      }
      if (shouldShow !== isShown) {
        root.dataset.dust = String(shouldShow);
        // The dust stays a little longer, so there is no gap before the real pages.
        clearIn = shouldShow ? 0 : 3;
      } else if (clearIn > 0 && --clearIn === 0) {
        dust.current!.clear();
      }
      isShown = shouldShow;
    }
    request = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(request);
      dust.current?.destroy();
      dust.current = null;
    };
  }, [canvasRef, from, getEnding, onStart, rootRef]);

  /** Called when a page is drawn and near the screen, and again when it leaves. */
  const showPage = useCallback((page: HTMLCanvasElement, isNear: boolean) => {
    if (isFrozen.current) return;
    if (isNear) {
      waiting.current.add(page);
      dust.current?.add(page);
      readyAt.current ??= performance.now();
      if (!dust.current) onStart();
    } else {
      waiting.current.delete(page);
      dust.current?.remove(page);
    }
  }, [onStart]);

  /** Call this before the real pages go, so the dust can carry on without them. */
  const freeze = useCallback(() => {
    isFrozen.current = true;
    dust.current?.freeze();
  }, []);

  return { showPage, freeze };
}

/** Whether every page that can be seen has been drawn. */
function hasPagesInView(root: HTMLElement): boolean {
  const pages = root.querySelectorAll<HTMLCanvasElement>(".viewer-page canvas");
  return [...pages].every(
    (page) => page.dataset.ready || page.getBoundingClientRect().top > window.innerHeight,
  );
}

/** The page in the middle of the point field, which doesn't fill its canvas. */
function getPictureBox(field: DOMRect | null): [number, number, number, number] {
  if (!field) return [0, 0, window.innerWidth, window.innerHeight];
  const height = Math.min(field.height * 0.8, field.width * 0.9);
  const width = height * 0.72;
  return [
    field.x + (field.width - width) / 2,
    field.y + (field.height - height) / 2,
    width,
    height,
  ];
}
