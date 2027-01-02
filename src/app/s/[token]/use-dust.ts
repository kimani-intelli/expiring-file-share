"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { createDust, getLastGrain, isMoving, type Dust } from "@/lib/viewer/dust";
import type { Ending } from "@/lib/viewer/fall";

/**
 * Runs the dust over the pages of an open file. It takes the place of the real
 * pages while they move, and gets out of the way when they are still.
 */
export function useDust({
  rootRef,
  canvasRef,
  getEnding,
  from,
}: {
  rootRef: RefObject<HTMLElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  getEnding: () => Ending;
  /** Where the grains start from: the picture on the page before this one. */
  from: DOMRect | null;
}) {
  const dust = useRef<Dust | null>(null);
  const waiting = useRef(new Set<HTMLCanvasElement>());
  const openedAt = useRef<number | null>(null);
  const isFrozen = useRef(false);

  useEffect(() => {
    const root = rootRef.current!;
    const canvas = canvasRef.current!;
    const pages = waiting.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    dust.current = createDust(canvas);
    if (!dust.current) return;
    pages.forEach((page) => dust.current!.add(page));

    let request = 0;
    let isShown = false;
    function frame() {
      request = requestAnimationFrame(frame);
      const now = performance.now();
      const ending = getEnding();
      const times = { now, openedAt: openedAt.current, ...ending };
      const shouldShow = isMoving(times) && now < getLastGrain(ending);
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
      } else if (isShown) {
        dust.current!.clear();
      }
      if (shouldShow !== isShown) root.dataset.dust = String(shouldShow);
      isShown = shouldShow;
    }
    request = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(request);
      dust.current?.destroy();
      dust.current = null;
    };
  }, [canvasRef, from, getEnding, rootRef]);

  /** Called when a page is drawn and near the screen, and again when it leaves. */
  const showPage = useCallback((page: HTMLCanvasElement, isNear: boolean) => {
    if (isFrozen.current) return;
    if (isNear) {
      waiting.current.add(page);
      openedAt.current ??= performance.now();
      dust.current?.add(page);
    } else {
      waiting.current.delete(page);
      dust.current?.remove(page);
    }
  }, []);

  /** Call this before the real pages go, so the dust can carry on without them. */
  const freeze = useCallback(() => {
    isFrozen.current = true;
    dust.current?.freeze();
  }, []);

  return { showPage, freeze };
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
