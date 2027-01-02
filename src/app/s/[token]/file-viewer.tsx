"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BackIcon, DownloadIcon } from "@/components/icons";
import { formatClock } from "@/lib/clock";
import { getEnd, getFallMs } from "@/lib/viewer/fall";
import { isStillLive, type Opened } from "@/lib/viewer/open-file";
import { LinkGone } from "./link-gone";
import { useDust } from "./use-dust";
import { ViewerPage } from "./viewer-page";

const CHECK_MS = 10_000;

/** Shows a shared file until the visitor goes back, or until its link ends. */
export function FileViewer({
  name,
  linkUrl,
  lifetimeMs,
  isViewOnly,
  opened,
  from,
  isShown,
  onStart,
  onClose,
}: {
  name: string;
  linkUrl: string;
  lifetimeMs: number;
  isViewOnly: boolean;
  opened: Opened;
  /** Where the picture of a page was, before the file opened. */
  from: DOMRect | null;
  /** False until the file is ready. Until then the cover is still there. */
  isShown: boolean;
  onStart: () => void;
  onClose: () => void;
}) {
  const { file, endsAt, mark } = opened;
  const rootRef = useRef<HTMLDivElement>(null);
  const dustRef = useRef<HTMLCanvasElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const turnedOffAt = useRef<number | null>(null);
  const [msLeft, setMsLeft] = useState(() => endsAt - performance.now());
  const [isGone, setIsGone] = useState(false);

  const getEnding = useCallback(() => {
    // A view-only file is gone when its time is. Any other only leaves the page,
    // because the visitor may have a copy, so it goes all at once.
    if (isViewOnly) {
      const fallMs = getFallMs(lifetimeMs);
      return { fallsAt: endsAt - fallMs, fallMs, dropsAt: turnedOffAt.current };
    }
    const hasEnded = performance.now() >= endsAt;
    return {
      fallsAt: Infinity,
      fallMs: 0,
      dropsAt: turnedOffAt.current ?? (hasEnded ? endsAt : null),
    };
  }, [endsAt, isViewOnly, lifetimeMs]);

  const { showPage, freeze } = useDust({ rootRef, canvasRef: dustRef, getEnding, from, onStart });

  useEffect(() => {
    if (isGone) return;
    const look = () => {
      setMsLeft(turnedOffAt.current === null ? endsAt - performance.now() : 0);
      if (performance.now() < getEnd(getEnding())) return;
      freeze();
      onStart();
      setIsGone(true);
      // Tells the server too, so it destroys a view-only copy right away.
      void isStillLive(linkUrl);
    };
    const clock = setInterval(look, 100);
    const check = setInterval(async () => {
      if (!(await isStillLive(linkUrl))) turnedOffAt.current ??= performance.now();
    }, CHECK_MS);
    // A phone can pause the page, so the time is checked again when it comes back.
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(clock);
      clearInterval(check);
      document.removeEventListener("visibilitychange", look);
    };
  }, [endsAt, freeze, getEnding, isGone, linkUrl, onStart]);

  useEffect(() => {
    if (isShown) headingRef.current?.focus({ preventScroll: true });
  }, [isShown]);

  useEffect(() => {
    const leave = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    if (isGone) return;
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, [isGone, onClose]);

  // React runs effects twice in development, so this waits to see if it is real.
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    clearTimeout(closing.current);
    return () => {
      closing.current = setTimeout(() => file.close(), 0);
    };
  }, [file]);

  return (
    <div
      ref={rootRef}
      className="viewer-root"
      data-view-only={isViewOnly}
      data-waiting={!isShown}
    >
      {isGone ? (
        <div className="viewer-gone">
          {isViewOnly ? (
            <LinkGone title="This file destroyed itself.">
              Its time ran out or its owner turned it off. The copy behind this link can’t be
              opened again.
            </LinkGone>
          ) : (
            <LinkGone />
          )}
        </div>
      ) : (
        <div className="viewer starts-dark">
          <div className="viewer-bar" data-ending={msLeft <= 0}>
            <div className="wrap">
              <button type="button" onClick={onClose} className="viewer-back">
                <BackIcon />
                Back
              </button>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="min-w-0 truncate text-lg font-semibold outline-none"
              >
                {name}
              </h1>
              <p className="viewer-clock" role="timer" data-ending={msLeft < 30_000}>
                <span className="sr-only">
                  {isViewOnly ? "Self-destructs in " : "The link ends in "}
                </span>
                {formatClock(msLeft)}
              </p>
              {!isViewOnly && (
                <a
                  href={`${linkUrl}/download`}
                  aria-label={`Download ${name}`}
                  className="btn btn-ivory btn-small"
                >
                  <DownloadIcon />
                  <span className="max-sm:hidden">Download</span>
                </a>
              )}
            </div>
          </div>
          <div className="wrap">
            <div className="viewer-pages">
              {file.pages.map((page, index) => (
                <ViewerPage
                  key={index}
                  page={page}
                  mark={mark}
                  label={file.pages.length > 1 ? `${name}, page ${index + 1}` : name}
                  onNear={showPage}
                />
              ))}
            </div>
          </div>
        </div>
      )}
      <canvas ref={dustRef} aria-hidden="true" className="viewer-dust" />
    </div>
  );
}
