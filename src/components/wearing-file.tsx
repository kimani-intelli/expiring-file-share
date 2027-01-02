"use client";

import { useEffect, useRef } from "react";
import { FileType } from "./file-type";

const WIDTH = 44;
const HEIGHT = 54;
/** Room above and beside the page for dust to drift into. */
const MARGIN = 18;
const GRAIN = 2;
const COLUMNS = WIDTH / GRAIN;
const ROWS = HEIGHT / GRAIN;
/** A live link always sheds a little, so a shared file looks different at once. */
const FIRST_WEAR = 0.16;
/** How long a grain keeps drifting after the edge has passed it. */
const TRAIL = 0.2;
const FRAME_MS = 1000 / 30;

interface Grain {
  x: number;
  y: number;
  /** How much wear it takes to lift this grain off, from 0 to 1. */
  holds: number;
  seed: number;
  isAccent: boolean;
}

/**
 * The file's icon, wearing away from its top right corner as its link runs out.
 * It is only a picture: the time left is always written next to it.
 */
export function WearingFile({
  name,
  shareLeft,
}: {
  name: string;
  /** From 1 when the link is new to 0 when it expires. Null without a link. */
  shareLeft: number | null;
}) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wantedRef = useRef(0);
  const wakeRef = useRef<() => void>(undefined);

  useEffect(() => {
    wantedRef.current = shareLeft === null ? 0 : FIRST_WEAR + (1 - FIRST_WEAR) * (1 - shareLeft);
    wakeRef.current?.();
  }, [shareLeft]);

  useEffect(() => {
    const box = boxRef.current!;
    const canvas = canvasRef.current!;
    const pen = canvas.getContext("2d");
    if (!pen) return;

    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const style = getComputedStyle(box);
    const paper = style.getPropertyValue("--color-ivory");
    const accent = style.getPropertyValue("--color-accent");
    const ink = style.getPropertyValue("--color-night");
    const label = box.textContent ?? "";
    const grains = makeGrains();

    let wear = isStill ? wantedRef.current : 0;
    let frame = 0;
    let last = 0;
    let isVisible = false;
    let isGone = false;

    function draw(time: number) {
      const ratio = Math.ceil(window.devicePixelRatio || 1);
      const width = (WIDTH + MARGIN) * ratio;
      if (canvas.width !== width) {
        canvas.width = width;
        canvas.height = (HEIGHT + MARGIN) * ratio;
      }
      pen!.setTransform(ratio, 0, 0, ratio, 0, MARGIN * ratio);
      pen!.clearRect(0, -MARGIN, WIDTH + MARGIN, HEIGHT + MARGIN);

      pen!.fillStyle = paper;
      drawPage(pen!);
      pen!.fillStyle = ink;
      pen!.font = `650 11px ${style.fontFamily}`;
      pen!.fillText(label, 5, HEIGHT - 6);

      for (const grain of grains) {
        if (grain.holds < wear) pen!.clearRect(grain.x, grain.y, GRAIN, GRAIN);
      }
      for (const grain of grains) {
        const age = (wear - grain.holds) / TRAIL;
        if (age <= 0 || age >= 1) continue;
        const drift = isStill ? grain.seed * 0.7 : (time / 3600 + grain.seed) % 1;
        pen!.globalAlpha = (1 - drift) * (1 - age * 0.6);
        pen!.fillStyle = grain.isAccent ? accent : paper;
        pen!.fillRect(
          grain.x + drift * (5 + grain.seed * 12),
          grain.y - drift * (2 + (1 - grain.seed) * 14) + Math.sin(drift * 5 + grain.seed * 9),
          GRAIN * (1 - drift * 0.45),
          GRAIN * (1 - drift * 0.45),
        );
      }
      pen!.globalAlpha = 1;
      box.dataset.drawn = "true";
    }

    function step(time: number) {
      frame = 0;
      if (time - last >= FRAME_MS) {
        const seconds = Math.min(0.1, (time - last) / 1000);
        last = time;
        const gap = wantedRef.current - wear;
        wear = Math.abs(gap) < 0.001 ? wantedRef.current : wear + gap * (1 - Math.exp(-3 * seconds));
        draw(time);
      }
      // A file without a link is a still picture, so it stops here.
      if (wear > 0 || wantedRef.current > 0) wake();
    }

    function wake() {
      if (isGone || !isVisible || frame) return;
      if (isStill) {
        wear = wantedRef.current;
        draw(0);
        return;
      }
      frame = requestAnimationFrame(step);
    }

    wakeRef.current = wake;
    const watcher = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      wake();
    });
    // The label is part of the picture, so its font has to be ready first.
    document.fonts.ready.then(() => {
      if (!isGone) watcher.observe(box);
    });

    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      wakeRef.current = undefined;
    };
  }, [name]);

  return (
    <span ref={boxRef} aria-hidden="true" className="wearing-file">
      <FileType name={name} />
      <canvas ref={canvasRef} />
    </span>
  );
}

function makeGrains(): Grain[] {
  return Array.from({ length: COLUMNS * ROWS }, (_, index) => {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const across = column / (COLUMNS - 1);
    const down = row / (ROWS - 1);
    return {
      x: column * GRAIN,
      y: row * GRAIN,
      holds: 1 - (across * 0.52 + (1 - down) * 0.26 + random(index) * 0.22),
      seed: random(index + 5000),
      isAccent: random(index + 9000) > 0.9,
    };
  });
}

/** The same value for the same index, so the page always wears the same way. */
function random(index: number): number {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function drawPage(pen: CanvasRenderingContext2D) {
  const round = 4;
  pen.beginPath();
  pen.moveTo(round, 0);
  pen.lineTo(WIDTH * 0.68, 0);
  pen.lineTo(WIDTH, HEIGHT * 0.26);
  pen.arcTo(WIDTH, HEIGHT, 0, HEIGHT, round);
  pen.arcTo(0, HEIGHT, 0, 0, round);
  pen.arcTo(0, 0, WIDTH, 0, round);
  pen.fill();
}
