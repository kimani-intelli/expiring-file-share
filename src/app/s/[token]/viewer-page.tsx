"use client";

import { useEffect, useRef, useState } from "react";
import type { Page } from "@/lib/viewer/pages";

const MAX_PIXELS_WIDE = 1900;

/** One page of a file, drawn as a picture once it is near the screen. */
export function ViewerPage({
  page,
  mark,
  label,
  onNear,
}: {
  page: Page;
  /** Only view-only files have one. */
  mark: string | null;
  label: string;
  onNear: (canvas: HTMLCanvasElement, isNear: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current!;
    let isStopped = false;
    let isNear = false;
    let state: "empty" | "drawing" | "drawn" = "empty";

    async function draw() {
      state = "drawing";
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      // Drawn on its own canvas first, because a PDF appears a piece at a time.
      const draft = document.createElement("canvas");
      draft.width = Math.round(Math.min(MAX_PIXELS_WIDE, canvas.clientWidth * ratio));
      draft.height = Math.round((draft.width * page.height) / page.width);
      await page.draw(draft);
      if (isStopped) return;
      if (mark) drawMark(draft, mark);
      canvas.width = draft.width;
      canvas.height = draft.height;
      canvas.getContext("2d")!.drawImage(draft, 0, 0);
      draft.width = draft.height = 0;
      state = "drawn";
      if (isNear) onNear(canvas, true);
      canvas.dataset.ready = "true";
      const words = await page.readText();
      if (!isStopped) setText(words);
    }

    const watcher = new IntersectionObserver(
      ([entry]) => {
        isNear = entry.isIntersecting;
        if (state === "drawn") onNear(canvas, isNear);
        else if (isNear && state === "empty") {
          draw().catch((error) => console.error("A page was not drawn:", error));
        }
      },
      { rootMargin: "40% 0px" },
    );
    watcher.observe(canvas);

    return () => {
      isStopped = true;
      watcher.disconnect();
      onNear(canvas, false);
      // Empties the memory that held the picture.
      canvas.width = canvas.height = 0;
      delete canvas.dataset.ready;
    };
  }, [page, mark, onNear]);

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
