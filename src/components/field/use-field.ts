"use client";

import { useEffect, useRef, type RefObject } from "react";
import { createField, type Frame, type ShapeName } from "./field";

/** What a scene asks for. The hook eases towards it. */
export interface Target extends Pick<Frame, "spent" | "broken" | "center" | "size"> {
  /** A place along the path. 1.5 is halfway from its second shape to its third. */
  stage: number;
  yaw: number;
  /** How far the shape turns from side to side by itself. */
  sway: number;
  dawn?: number;
}

/**
 * Runs the point field on a canvas while it is on screen. `getTarget` is called
 * on every frame, and `onFrame` gets the eased values for anything drawn on top.
 */
export function useField(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  path: readonly ShapeName[],
  getTarget: (width: number, height: number) => Target,
  onFrame?: (now: Target) => void,
) {
  // Kept in a ref, so a new target doesn't start the field again.
  const scene = useRef({ getTarget, onFrame, redraw: () => {} });
  useEffect(() => {
    scene.current.getTarget = getTarget;
    scene.current.onFrame = onFrame;
    scene.current.redraw();
  }, [getTarget, onFrame]);

  useEffect(() => {
    const current = scene.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let field: ReturnType<typeof createField> = null;
    let isStopped = false;
    let isVisible = false;
    let request = 0;
    let last = 0;
    let time = 0;
    let now: Target | null = null;
    const pointer = { x: -9999, y: -9999, push: 0, wanted: 0, yaw: 0, pitch: 0 };

    function tick(timestamp: number) {
      request = 0;
      if (!field || !isVisible || !canvas) return;
      const delta = Math.min(0.05, last ? (timestamp - last) / 1000 : 0.016);
      last = timestamp;
      if (!isStill) time += delta;

      const target = current.getTarget(canvas.clientWidth, canvas.clientHeight);
      const ease = (speed: number) => (isStill ? 1 : 1 - Math.exp(-delta * speed));
      now ??= { ...target, stage: isStill ? target.stage : 0, broken: 0 };
      const isArriving = now.stage < 1;
      // The first shape gathers at a steady pace. After that it follows along.
      const stage = isStill
        ? Math.round(target.stage)
        : isArriving && target.stage > now.stage
          ? Math.min(target.stage, now.stage + delta * 0.62)
          : now.stage + (target.stage - now.stage) * ease(6);
      const glide = ease(5);
      now = {
        stage,
        spent: now.spent + (target.spent - now.spent) * ease(9),
        // The link has to be whole before it can break.
        broken:
          target.broken && Math.abs(stage - target.stage) > 0.06
            ? now.broken
            : now.broken + (target.broken - now.broken) * ease(target.broken ? 2.6 : 8),
        sway: target.sway,
        dawn: target.dawn ?? 0,
        size: now.size + (target.size - now.size) * glide,
        yaw: now.yaw + (target.yaw - now.yaw) * glide,
        center: [
          now.center[0] + (target.center[0] - now.center[0]) * glide,
          now.center[1] + (target.center[1] - now.center[1]) * glide,
        ],
      };

      pointer.push += (pointer.wanted - pointer.push) * ease(5);
      const lean = pointer.wanted
        ? [
            (pointer.x / canvas.clientWidth - 0.5) * 0.34,
            (pointer.y / canvas.clientHeight - 0.5) * -0.22,
          ]
        : [0, 0];
      pointer.yaw += (lean[0] - pointer.yaw) * ease(3);
      pointer.pitch += (lean[1] - pointer.pitch) * ease(3);

      const step = Math.min(Math.floor(now.stage), path.length - 2);
      field.draw({
        from: path[step],
        to: path[step + 1],
        amount: now.stage - step,
        spent: now.spent,
        broken: now.broken,
        dawn: now.dawn ?? 0,
        center: now.center,
        size: now.size,
        time,
        tilt: [now.yaw + pointer.yaw + Math.sin(time * 0.45) * now.sway, pointer.pitch],
        pointer: [pointer.x, pointer.y],
        push: pointer.push,
      });
      current.onFrame?.(now);
      if (!isStill) schedule();
    }

    function schedule() {
      if (!request && !isStopped) request = requestAnimationFrame(tick);
    }

    current.redraw = schedule;

    function follow(event: PointerEvent) {
      if (isStill || event.pointerType !== "mouse" || !canvas) return;
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.wanted = 1;
    }
    const leave = () => (pointer.wanted = 0);

    const resizes = new ResizeObserver(() => {
      field?.resize();
      schedule();
    });
    const views = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      last = 0;
      schedule();
    });

    // The address is drawn with the page's own typeface, so wait for it.
    void document.fonts.ready.then(() => {
      if (isStopped) return;
      field = createField(canvas);
      if (!field) return;
      resizes.observe(canvas);
      views.observe(canvas);
      canvas.dataset.ready = "true";
    });
    window.addEventListener("pointermove", follow, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    if (isStill) window.addEventListener("scroll", schedule, { passive: true });

    return () => {
      isStopped = true;
      current.redraw = () => {};
      cancelAnimationFrame(request);
      resizes.disconnect();
      views.disconnect();
      window.removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", schedule);
      field?.destroy();
    };
  }, [canvasRef, path]);
}
