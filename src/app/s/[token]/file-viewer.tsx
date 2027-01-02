"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DarkHeader } from "@/components/dark-header";
import { DownloadIcon } from "@/components/icons";
import { formatClock } from "@/lib/clock";
import { isStillLive, type Opened } from "@/lib/viewer/open-file";
import { getWear } from "@/lib/viewer/wear";
import { ViewerPage } from "./viewer-page";

const CHECK_MS = 10_000;
/** How long a view-only file takes to fall apart when its link is turned off. */
const COLLAPSE_MS = 1800;

/** Shows a shared file until it is closed, or until its link ends. */
export function FileViewer({
  name,
  linkUrl,
  lifetimeMs,
  isViewOnly,
  opened,
  onClose,
  onEnd,
}: {
  name: string;
  linkUrl: string;
  lifetimeMs: number;
  isViewOnly: boolean;
  opened: Opened;
  onClose: () => void;
  onEnd: () => void;
}) {
  const { file, endsAt, mark } = opened;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [msLeft, setMsLeft] = useState(() => endsAt - performance.now());
  const turnedOffAt = useRef<number | null>(null);

  const readWear = useCallback(() => {
    // The visitor can keep an ordinary file, so there is no point destroying it.
    if (!isViewOnly) return 0;
    const now = performance.now();
    const spent = getWear(endsAt - now, lifetimeMs);
    const collapsed =
      turnedOffAt.current === null ? 0 : (now - turnedOffAt.current) / COLLAPSE_MS;
    return Math.min(1, Math.max(spent, collapsed));
  }, [endsAt, isViewOnly, lifetimeMs]);

  useEffect(() => {
    const hasEnded = () =>
      isViewOnly
        ? readWear() >= 1
        : turnedOffAt.current !== null || performance.now() >= endsAt;
    const look = () => {
      setMsLeft(turnedOffAt.current === null ? endsAt - performance.now() : 0);
      if (hasEnded()) onEnd();
    };
    const clock = setInterval(look, 200);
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
  }, [endsAt, isViewOnly, linkUrl, onEnd, readWear]);

  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  // React runs effects twice in development, so this waits to see if it is real.
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    clearTimeout(closing.current);
    return () => {
      closing.current = setTimeout(() => file.close(), 0);
    };
  }, [file]);

  return (
    <div className="viewer starts-dark" data-view-only={isViewOnly}>
      <DarkHeader />
      <div className="viewer-bar">
        <div className="wrap">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mr-auto min-w-0 truncate text-lg font-semibold outline-none"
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
          <button type="button" onClick={onClose} className="btn btn-night btn-small">
            Close
          </button>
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
              getWear={readWear}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
