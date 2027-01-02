"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { DownloadIcon } from "@/components/icons";
import { LifetimeChoice } from "@/components/lifetime-choice";
import { Ticket } from "@/components/ticket";
import type { LinkLifetime } from "@/lib/share-links";
import { TICKETS } from "@/lib/ticket";
import { prefersReducedMotion, useOnceInView } from "./use-in-view";

const UNITS: Record<LinkLifetime, { size: number; name: string }> = {
  "1h": { size: 5, name: "minute" },
  "24h": { size: 1, name: "hour" },
  "7d": { size: 1, name: "day" },
};

/** A working example: pick a lifetime, move the clock, see what a visitor sees. */
export function Demo() {
  const sliderId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const [lifetime, setLifetime] = useState<LinkLifetime>("24h");
  const [torn, setTorn] = useState(0);
  const [isOff, setIsOff] = useState(false);

  const ticket = TICKETS.find(({ value }) => value === lifetime)!;
  const left = isOff ? 0 : ticket.stubs - torn;
  const works = left > 0;

  const stopIntro = useCallback(() => clearInterval(introRef.current), []);
  useEffect(() => stopIntro, [stopIntro]);

  // Moves the clock a little by itself, to show that it can be moved.
  const playIntro = useCallback(() => {
    if (prefersReducedMotion()) return;
    let hour = 0;
    introRef.current = setInterval(() => {
      hour += 1;
      setTorn(hour);
      if (hour === 7) clearInterval(introRef.current);
    }, 170);
  }, []);
  useOnceInView(panelRef, playIntro, 0.6);

  function pick(next: LinkLifetime) {
    stopIntro();
    setLifetime(next);
    setTorn(0);
    setIsOff(false);
  }

  return (
    <div
      ref={panelRef}
      className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
    >
      <div>
        <div className="demo-choices">
          <LifetimeChoice legend="The link lasts" value={lifetime} onChange={pick} />
        </div>

        <Ticket
          key={lifetime}
          stubs={ticket.stubs}
          left={left}
          className="ticket-new mt-8 h-32 sm:h-40"
          bodyClassName="grid w-28 shrink-0 place-content-center px-3 text-center sm:w-44"
        >
          <span className="text-4xl leading-none font-extrabold tracking-tight tabular-nums sm:text-6xl">
            {left * UNITS[lifetime].size}
          </span>
          <span className="mt-1 text-sm font-bold sm:text-base">
            {plural(left * UNITS[lifetime].size, UNITS[lifetime].name)} left
          </span>
        </Ticket>

        <label htmlFor={sliderId} className="mt-10 block font-bold">
          Move the clock
        </label>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={ticket.stubs}
          value={torn}
          disabled={isOff}
          aria-valuetext={describe(torn, lifetime)}
          onPointerDown={stopIntro}
          onKeyDown={stopIntro}
          onChange={(event) => setTorn(Number(event.target.value))}
          className="clock mt-2"
        />
        <div className="mt-3 flex min-h-12 flex-wrap items-center justify-between gap-4">
          <p className="tabular-nums">{describe(torn, lifetime)}</p>
          {works ? (
            <button
              type="button"
              onClick={() => {
                stopIntro();
                setIsOff(true);
              }}
              className="text-link"
            >
              Turn the link off early
            </button>
          ) : (
            <button type="button" onClick={() => pick(lifetime)} className="text-link">
              Start again
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="font-bold">What your friend sees</p>
        <div className="visitor mt-4" data-works={works} role="status">
          {works ? (
            <div key="works" className="visitor-page">
              <p className="text-2xl font-extrabold tracking-tight break-words">
                beach-photos.zip
              </p>
              <p className="mt-1 text-ink-soft">41.8 MB</p>
              <span className="btn btn-ink mt-6">
                <DownloadIcon />
                Download
              </span>
            </div>
          ) : (
            <div key="gone" className="visitor-page">
              <p className="text-2xl font-extrabold tracking-tight">
                This link isn’t available
              </p>
              <p className="mt-2 text-ink-soft">
                It may have expired or been turned off. Ask the person who sent it for a new
                one.
              </p>
            </div>
          )}
        </div>
        <p className="mt-4 text-sm text-paper-deep">
          This is an example, so there’s no real file behind it.
        </p>
      </div>
    </div>
  );
}

function describe(torn: number, lifetime: LinkLifetime): string {
  if (torn === 0) return "You just made the link";
  const { size, name } = UNITS[lifetime];
  return `${torn * size} ${plural(torn * size, name)} later`;
}

function plural(amount: number, word: string): string {
  return amount === 1 ? word : `${word}s`;
}
