"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DarkHeader } from "@/components/dark-header";
import { formatClock } from "@/lib/clock";
import { isStillLive, type Opened } from "@/lib/viewer/open-copy";
import { getWear } from "@/lib/viewer/wear";
import { SealedPage } from "./sealed-page";

const CHECK_MS = 10_000;
/** How long the file takes to fall apart when its owner turns the link off. */
const COLLAPSE_MS = 1800;

/** A view-only file, until its time runs out or its owner turns it off. */
export function SealedFile({
  name,
  linkUrl,
  lifetimeMs,
  opened,
  onDestroyed,
}: {
  name: string;
  linkUrl: string;
  lifetimeMs: number;
  opened: Opened;
  onDestroyed: () => void;
}) {
  const { file, endsAt, mark } = opened;
  const [msLeft, setMsLeft] = useState(() => endsAt - performance.now());
  const turnedOffAt = useRef<number | null>(null);

  const readWear = useCallback(() => {
    const now = performance.now();
    const spent = getWear(endsAt - now, lifetimeMs);
    const collapsed =
      turnedOffAt.current === null ? 0 : (now - turnedOffAt.current) / COLLAPSE_MS;
    return Math.min(1, Math.max(spent, collapsed));
  }, [endsAt, lifetimeMs]);

  useEffect(() => {
    const clock = setInterval(() => {
      setMsLeft(turnedOffAt.current === null ? endsAt - performance.now() : 0);
      if (readWear() >= 1) onDestroyed();
    }, 200);
    const check = setInterval(async () => {
      if (!(await isStillLive(linkUrl))) turnedOffAt.current ??= performance.now();
    }, CHECK_MS);
    return () => {
      clearInterval(clock);
      clearInterval(check);
    };
  }, [endsAt, linkUrl, onDestroyed, readWear]);

  // A phone can pause the page, so the time is checked again when it comes back.
  useEffect(() => {
    const wake = () => {
      if (document.visibilityState === "visible" && readWear() >= 1) onDestroyed();
    };
    document.addEventListener("visibilitychange", wake);
    return () => document.removeEventListener("visibilitychange", wake);
  }, [onDestroyed, readWear]);

  useEffect(() => () => file.close(), [file]);

  return (
    <div className="sealed starts-dark">
      <DarkHeader />
      <div className="sealed-bar">
        <div className="wrap">
          <h1 className="min-w-0 truncate text-lg font-semibold">{name}</h1>
          <p className="sealed-clock" role="timer" data-ending={msLeft < 30_000}>
            <span className="sr-only">Self-destructs in </span>
            {formatClock(msLeft)}
          </p>
        </div>
      </div>
      <div className="wrap">
        <div className="sealed-pages">
          {file.pages.map((page, index) => (
            <SealedPage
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
