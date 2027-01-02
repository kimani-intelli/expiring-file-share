"use client";

import { useId } from "react";
import type { LinkLifetime } from "@/lib/share-links";
import { TICKETS } from "@/lib/ticket";

export function LifetimeChoice({
  legend,
  value,
  onChange,
}: {
  legend: string;
  value: LinkLifetime;
  onChange: (value: LinkLifetime) => void;
}) {
  const name = useId();
  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <legend className="float-left font-bold">{legend}</legend>
      <div className="choices">
        {TICKETS.map((ticket) => (
          <label key={ticket.value} className="choice">
            <input
              type="radio"
              name={name}
              value={ticket.value}
              checked={value === ticket.value}
              onChange={() => onChange(ticket.value)}
            />
            {ticket.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
