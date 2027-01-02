"use client";

import { useId } from "react";
import type { LinkLifetime } from "@/lib/share-links";
import { LIFETIMES } from "@/lib/time-left";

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
        {LIFETIMES.map((lifetime) => (
          <label key={lifetime.value} className="choice">
            <input
              type="radio"
              name={name}
              value={lifetime.value}
              checked={value === lifetime.value}
              onChange={() => onChange(lifetime.value)}
            />
            {lifetime.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
