"use client";

import { useEffect, useState, type PointerEvent } from "react";
import { FileSheet } from "@/components/file-sheet";
import { Ticket } from "@/components/ticket";

const STUBS = 24;
const LEFT_AFTER_INTRO = 19;

/** A few stubs fall off on arrival. Press any stub to tear from there. */
export function HeroTicket() {
  const [left, setLeft] = useState(STUBS);

  useEffect(() => {
    const timer = setTimeout(() => setLeft(LEFT_AFTER_INTRO), 900);
    return () => clearTimeout(timer);
  }, []);

  // A used-up ticket is replaced, so there is always something to tear.
  useEffect(() => {
    if (left > 0) return;
    const timer = setTimeout(() => setLeft(STUBS), 1700);
    return () => clearTimeout(timer);
  }, [left]);

  function tear(event: PointerEvent<HTMLDivElement>) {
    const stub = (event.target as Element).closest(".stub");
    if (!stub?.parentElement) return;
    const index = [...stub.parentElement.children].indexOf(stub);
    if (index < left) setLeft(index);
  }

  return (
    <div aria-hidden="true" className="hero-art">
      <FileSheet kind="sheet" className="hero-sheet hero-sheet-1" />
      <FileSheet kind="image" className="hero-sheet hero-sheet-2" />
      <FileSheet kind="slides" className="hero-sheet hero-sheet-3" />
      <div className="hero-ticket" onPointerDown={tear}>
        <Ticket
          stubs={STUBS}
          left={left}
          labels
          bodyClassName="flex items-center gap-4 px-6 sm:gap-6 sm:px-9"
        >
          <FileSheet kind="archive" className="w-12 shrink-0 sm:w-20" />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight whitespace-nowrap sm:text-3xl">
              beach-photos.zip
            </span>
            <span className="mt-1 block font-semibold whitespace-nowrap sm:text-lg">
              {left === 0 ? "Link expired" : `Link works for ${left} more ${left === 1 ? "hour" : "hours"}`}
            </span>
          </span>
        </Ticket>
      </div>
    </div>
  );
}
