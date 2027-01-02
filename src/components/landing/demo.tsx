"use client";

import { useId, useState } from "react";
import { FileField } from "@/components/field/file-field";
import { DownloadIcon } from "@/components/icons";
import { LifetimeChoice } from "@/components/lifetime-choice";
import { RollingNumber } from "@/components/rolling-number";
import { TimeScale } from "@/components/time-scale";
import type { LinkLifetime } from "@/lib/share-links";
import { formatTimeLeft, LIFETIMES } from "@/lib/time-left";

const MARKS = 120;
const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** The two units worth showing for each lifetime. */
const UNITS: Record<LinkLifetime, [Unit, Unit]> = {
  "1h": [
    { name: "minutes", ms: MINUTE_MS },
    { name: "seconds", ms: SECOND_MS },
  ],
  "24h": [
    { name: "hours", ms: HOUR_MS },
    { name: "minutes", ms: MINUTE_MS },
  ],
  "7d": [
    { name: "days", ms: DAY_MS },
    { name: "hours", ms: HOUR_MS },
  ],
};

interface Unit {
  name: string;
  ms: number;
}

/** A working example: pick a lifetime, move the time, see what a visitor sees. */
export function Demo() {
  const sliderId = useId();
  const [lifetime, setLifetime] = useState<LinkLifetime>("24h");
  const [marksLeft, setMarksLeft] = useState(92);
  const [isOff, setIsOff] = useState(false);

  const { ms } = LIFETIMES.find(({ value }) => value === lifetime)!;
  const shareLeft = isOff ? 0 : marksLeft / MARKS;
  const msLeft = Math.round(ms * shareLeft);
  const works = msLeft > 0;
  const [large, small] = UNITS[lifetime];

  function restart(next: LinkLifetime) {
    setLifetime(next);
    setMarksLeft(MARKS);
    setIsOff(false);
  }

  return (
    <div className="demo panel on-dark">
      <div className="demo-bar">
        <LifetimeChoice legend="Link lasts" value={lifetime} onChange={restart} />
        {works ? (
          <button type="button" onClick={() => setIsOff(true)} className="btn btn-night btn-small">
            Turn off now
          </button>
        ) : (
          <button
            type="button"
            onClick={() => restart(lifetime)}
            className="btn btn-night btn-small"
          >
            Start again
          </button>
        )}
      </div>

      <div className="demo-main">
        <div className="demo-time">
          <p className="sr-only">{formatTimeLeft(msLeft)}</p>
          {[
            { name: large.name, value: Math.floor(msLeft / large.ms) },
            { name: small.name, value: Math.floor((msLeft % large.ms) / small.ms) },
          ].map(({ name, value }, index) => (
            <div key={index} aria-hidden="true">
              <RollingNumber value={value} />
              <span className="demo-unit">{name}</span>
            </div>
          ))}
        </div>

        <div className="demo-visitor">
          <FileField spent={works ? 1 - shareLeft : 0} isGone={!works} className="demo-field" />
          <div className="grid" role="status">
            <div className="demo-view" data-shown={works} inert={!works}>
              <div className="min-w-0">
                <p className="text-lg font-semibold tracking-[-0.02em]">Project proposal.pdf</p>
                <p className="text-ivory-soft">2.4 MB</p>
              </div>
              <span className="btn btn-ivory btn-small">
                <DownloadIcon />
                Download
              </span>
            </div>
            <div className="demo-view" data-shown={!works} inert={works}>
              <div>
                <p className="text-lg font-semibold tracking-[-0.02em]">
                  This link isn’t available.
                </p>
                <p className="text-ivory-soft">Your friend can’t see what it was.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="scrub" data-off={isOff}>
        <TimeScale
          shareLeft={shareLeft}
          marks={MARKS}
          focus={isOff ? undefined : marksLeft}
        />
        <input
          id={sliderId}
          type="range"
          min={0}
          max={MARKS}
          value={isOff ? 0 : marksLeft}
          disabled={isOff}
          aria-label="Time left on the link"
          aria-valuetext={formatTimeLeft(msLeft)}
          onChange={(event) => setMarksLeft(Number(event.target.value))}
        />
      </div>
      <div className="mt-5 flex flex-wrap justify-between gap-x-8 gap-y-1 text-[0.9375rem] text-ivory-soft">
        <label htmlFor={sliderId}>Drag to move time</label>
        <p>An example, with no real file behind it</p>
      </div>
    </div>
  );
}
