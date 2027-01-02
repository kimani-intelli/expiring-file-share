"use client";

import { useEffect, useRef, useState } from "react";
import type { Page } from "@/lib/viewer/pages";

/** The size of one grain, in CSS pixels. */
const GRAIN = 5;
/** How long a grain keeps drifting after it comes loose. */
const TRAIL = 0.16;
const MAX_PIXELS_WIDE = 1800;

/**
 * One page of a file, drawn as a picture. `getWear` says how far it has fallen
 * apart, and is asked on every frame once that has started.
 */
export function ViewerPage({
  page,
  mark,
  label,
  getWear,
}: {
  page: Page;
  /** Only view-only files have one. */
  mark: string | null;
  label: string;
  getWear: () => number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current!;
    const source = document.createElement("canvas");
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let isStopped = false;
    let isVisible = false;
    let isDrawing = false;
    let dust: ReturnType<typeof createDust> | null = null;

    async function prepare() {
      if (isDrawing || dust) return;
      isDrawing = true;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      source.width = Math.round(Math.min(MAX_PIXELS_WIDE, canvas.clientWidth * ratio));
      source.height = Math.round((source.width * page.height) / page.width);
      await page.draw(source);
      if (isStopped) return;
      if (mark) drawMark(source, mark);
      dust = createDust(source, (GRAIN * source.width) / canvas.clientWidth);
      canvas.width = source.width;
      canvas.height = source.height;
      canvas.dataset.ready = "true";
      tick(performance.now());
      setText(await page.readText());
    }

    function tick(time: number) {
      frame = 0;
      if (!dust || isStopped) return;
      const wear = getWear();
      dust.paint(canvas, source, wear, isStill ? 0 : time);
      if (isVisible) schedule(wear);
    }

    // A whole page is a still picture, so it only looks again now and then.
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule(wear: number) {
      clearTimeout(timer);
      if (wear > 0) frame ||= requestAnimationFrame(tick);
      else timer = setTimeout(() => tick(performance.now()), 250);
    }

    const watcher = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (!isVisible) return;
        if (dust) tick(performance.now());
        else void prepare().catch((error) => console.error("A page was not drawn:", error));
      },
      { rootMargin: "60% 0px" },
    );
    watcher.observe(canvas);

    return () => {
      isStopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      watcher.disconnect();
      // Empties the memory that held the picture.
      source.width = source.height = 0;
      canvas.width = canvas.height = 0;
    };
  }, [page, mark, getWear]);

  return (
    <div className="viewer-page" style={{ maxWidth: page.width }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        style={{ aspectRatio: `${page.width} / ${page.height}` }}
        onContextMenu={(event) => mark && event.preventDefault()}
      />
      {text && <p className="sr-only">{text}</p>}
    </div>
  );
}

/** Faint, repeated and at an angle, so it can't simply be cropped out. */
function drawMark(canvas: HTMLCanvasElement, mark: string) {
  const pen = canvas.getContext("2d")!;
  const size = Math.max(12, canvas.width / 55);
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.font = `600 ${size}px ui-monospace, Menlo, Consolas, monospace`;
  pen.textAlign = "center";
  pen.rotate(-0.42);
  const reach = canvas.width + canvas.height;
  for (let y = -reach / 2; y < reach; y += size * 11) {
    for (let x = -reach / 2; x < reach; x += size * 24) {
      // Dark and light together, so it shows on any picture.
      pen.fillStyle = "rgb(255 255 255 / 0.13)";
      pen.fillText(mark, x + 1, y + 1);
      pen.fillStyle = "rgb(0 0 0 / 0.085)";
      pen.fillText(mark, x, y);
    }
  }
  pen.setTransform(1, 0, 0, 1, 0, 0);
}

interface Grain {
  x: number;
  y: number;
  color: string;
  /** How much wear it takes to shake this grain loose, from 0 to 1. */
  holds: number;
  seed: number;
}

/** Breaks a picture into grains that leave from its top right corner. */
function createDust(source: HTMLCanvasElement, grain: number) {
  const columns = Math.ceil(source.width / grain);
  const rows = Math.ceil(source.height / grain);

  // A tiny copy of the picture gives each grain its color.
  const small = document.createElement("canvas");
  small.width = columns;
  small.height = rows;
  const smallPen = small.getContext("2d", { willReadFrequently: true })!;
  smallPen.drawImage(source, 0, 0, columns, rows);
  const colors = smallPen.getImageData(0, 0, columns, rows).data;

  const grains: Grain[] = Array.from({ length: columns * rows }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const across = column / Math.max(1, columns - 1);
    const down = row / Math.max(1, rows - 1);
    const clump = random(Math.floor(column / 7) + Math.floor(row / 7) * 997);
    return {
      x: column * grain,
      y: row * grain,
      color: `rgb(${colors[index * 4]} ${colors[index * 4 + 1]} ${colors[index * 4 + 2]})`,
      holds: 1 - TRAIL - (1 - TRAIL) * (across * 0.34 + (1 - down) * 0.24 + clump * 0.2 + random(index + 7) * 0.22),
      seed: random(index + 5000),
    };
  });

  const mask = smallPen.createImageData(columns, rows);

  return {
    paint(canvas: HTMLCanvasElement, picture: HTMLCanvasElement, wear: number, time: number) {
      const pen = canvas.getContext("2d")!;
      pen.globalCompositeOperation = "source-over";
      pen.globalAlpha = 1;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      if (wear >= 1) return;
      pen.drawImage(picture, 0, 0);
      if (wear <= 0) return;

      grains.forEach(({ holds }, index) => {
        mask.data[index * 4 + 3] = holds > wear ? 255 : 0;
      });
      smallPen.putImageData(mask, 0, 0);
      pen.imageSmoothingEnabled = false;
      pen.globalCompositeOperation = "destination-in";
      pen.drawImage(small, 0, 0, columns * grain, rows * grain);
      pen.globalCompositeOperation = "source-over";

      for (const { x, y, color, holds, seed } of grains) {
        const age = (wear - holds) / TRAIL;
        // Half of them is plenty, and keeps large pages smooth.
        if (age <= 0 || age >= 1 || seed > 0.5) continue;
        const swirl = Math.sin(time / 900 + seed * 40) * grain;
        const drift = age * grain * (8 + seed * 44);
        const size = grain * (1 - age * 0.6);
        pen.globalAlpha = 1 - age;
        pen.fillStyle = color;
        pen.fillRect(x + drift + swirl, y - drift * (0.25 + seed) + swirl, size, size);
      }
    },
  };
}

/** The same value for the same index, so a page always falls apart the same way. */
function random(index: number): number {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}
