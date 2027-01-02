"use client";

import { useId } from "react";
import type { LinkLifetime } from "@/lib/share-links";
import { LIFETIMES } from "@/lib/time-left";

export function LifetimeChoice({
  label,
  value,
  onChange,
}: {
  label: string;
  value: LinkLifetime;
  onChange: (value: LinkLifetime) => void;
}) {
  const name = useId();
  const labelId = useId();
  return (
    // Not a fieldset: Safari always puts a legend on a line of its own.
    <div
      role="radiogroup"
      aria-labelledby={labelId}
      className="flex flex-wrap items-center gap-x-4 gap-y-2"
    >
      <span id={labelId} className="font-semibold">
        {label}
      </span>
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
    </div>
  );
}
