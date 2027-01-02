"use client";

import { useId, useState } from "react";
import { DownloadIcon } from "@/components/icons";
import { LifetimeChoice } from "@/components/lifetime-choice";
import { SCALE_TICKS, TimeScale } from "@/components/time-scale";
import type { LinkLifetime } from "@/lib/share-links";
import { formatTimeLeft, LIFETIMES } from "@/lib/time-left";
import { RollingNumber } from "./rolling-number";

const MINUTE_MS = 60 * 1000;

/** A working example: pick a lifetime, move the time, see what a visitor sees. */
export function Demo() {
  const sliderId = useId();
  const [lifetime, setLifetime] = useState<LinkLifetime>("24h");
  const [position, setPosition] = useState(14);
  const [isOff, setIsOff] = useState(false);

  const { ms } = LIFETIMES.find(({ value }) => value === lifetime)!;
  const shareLeft = isOff ? 0 : 1 - position / SCALE_TICKS;
  const msLeft = ms * shareLeft;
  const minutes = Math.round(msLeft / MINUTE_MS);
  const works = msLeft > 0;

  function restart(next: LinkLifetime) {
    setLifetime(next);
    setPosition(0);
    setIsOff(false);
  }

  return (
    <div className="demo">
      <div className="demo-controls">
        <LifetimeChoice legend="Link lasts" value={lifetime} onChange={restart} />

        <p className="demo-time">
          <span className="sr-only">{formatTimeLeft(msLeft)}</span>
          {[
            { unit: "days", value: Math.floor(minutes / 1440) },
            { unit: "hours", value: Math.floor((minutes % 1440) / 60) },
            { unit: "minutes", value: minutes % 60 },
          ].map(({ unit, value }) => (
            <span key={unit} aria-hidden="true">
              <RollingNumber value={value} />
              <span className="demo-unit">{unit}</span>
            </span>
          ))}
        </p>

        <div className="scrub" data-off={isOff}>
          <TimeScale shareLeft={shareLeft} focus={isOff ? undefined : SCALE_TICKS - position} />
          <input
            id={sliderId}
            type="range"
            min={0}
            max={SCALE_TICKS}
            value={SCALE_TICKS - position}
            disabled={isOff}
            aria-label="Time left on the link"
            aria-valuetext={formatTimeLeft(msLeft)}
            onChange={(event) => setPosition(SCALE_TICKS - Number(event.target.value))}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <label htmlFor={sliderId} className="text-ink-soft">
            Drag the scale to move time.
          </label>
          {works ? (
            <button type="button" onClick={() => setIsOff(true)} className="text-link">
              Turn off now
            </button>
          ) : (
            <button type="button" onClick={() => restart(lifetime)} className="text-link">
              Start again
            </button>
          )}
        </div>
      </div>

      <div className="demo-visitor" data-works={works}>
        <p className="text-sm font-semibold text-ink-soft">What they see</p>
        <div className="grid flex-1" role="status">
          <div className="demo-view" data-shown={works} inert={!works}>
            <p className="text-2xl font-semibold tracking-[-0.025em]">Project proposal.pdf</p>
            <p className="mt-1 text-ink-soft">2.4 MB</p>
            <span className="btn btn-ink mt-7">
              <DownloadIcon />
              Download
            </span>
          </div>
          <div className="demo-view" data-shown={!works} inert={works}>
            <p className="text-2xl font-semibold tracking-[-0.025em]">
              This link isn’t available.
            </p>
            <p className="mt-2 max-w-[34ch] text-ink-soft">
              It may have expired or been turned off. Ask the person who sent it for a new one.
            </p>
          </div>
        </div>
        <p className="text-sm text-ink-soft">Example only. There’s no file behind it.</p>
      </div>
    </div>
  );
}
