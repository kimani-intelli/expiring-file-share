"use client";

import { useState } from "react";
import { Ticket } from "@/components/ticket";
import { TICKETS } from "@/lib/ticket";

const ADVICE = {
  "1h": { when: "They’re waiting for it right now.", tone: "var(--color-clay)" },
  "24h": { when: "They’ll get to it some time today.", tone: "var(--color-amber)" },
  "7d": { when: "They’re away, or a few people need it.", tone: "var(--color-sage)" },
} as const;

/** One row per lifetime. Pointing at a row runs its ticket down to the last stub. */
export function Lifetimes() {
  const [running, setRunning] = useState<string | null>(null);

  return (
    <ul className="mt-12 space-y-5">
      {TICKETS.map(({ value, label, stubs }) => (
        <li
          key={value}
          onPointerEnter={() => setRunning(value)}
          onPointerLeave={() => setRunning(null)}
        >
          <Ticket
            stubs={stubs}
            left={running === value ? 1 : stubs}
            className="h-28 sm:h-32"
            bodyClassName="flex w-[68%] shrink-0 flex-col justify-center px-6 sm:w-[58%] sm:px-9 md:flex-row md:items-center md:justify-start md:gap-10"
            style={{ "--tone": ADVICE[value].tone } as React.CSSProperties}
          >
            <h3 className="text-2xl font-extrabold tracking-[-0.03em] whitespace-nowrap sm:text-4xl md:w-44">
              {label}
            </h3>
            <p className="mt-1 leading-snug font-semibold sm:text-lg md:mt-0">
              {ADVICE[value].when}
            </p>
          </Ticket>
        </li>
      ))}
    </ul>
  );
}
