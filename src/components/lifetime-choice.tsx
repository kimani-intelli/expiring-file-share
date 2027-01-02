"use client";

import { useId } from "react";
import { PRESETS } from "@/lib/lifetimes";

export function LifetimeChoice({
  label,
  value,
  onChange,
}: {
  label: string;
  /** In minutes. */
  value: number;
  onChange: (minutes: number) => void;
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
        {PRESETS.map((preset) => (
          <label key={preset.minutes} className="choice">
            <input
              type="radio"
              name={name}
              value={preset.minutes}
              checked={value === preset.minutes}
              onChange={() => onChange(preset.minutes)}
            />
            {preset.label}
          </label>
        ))}
      </div>
    </div>
  );
}
