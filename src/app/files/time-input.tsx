"use client";

import { useId, type Ref } from "react";
import { MAX_LIFETIME_MINUTES, UNITS, type UnitName } from "@/lib/lifetimes";

/** A length of time: an amount that can be typed or stepped, and its unit. */
export function TimeInput({
  ref,
  amount,
  unit,
  isValid,
  describedBy,
  onAmountChange,
  onUnitChange,
}: {
  ref: Ref<HTMLInputElement>;
  /** Kept as text, so a half-typed amount isn't changed under the reader. */
  amount: string;
  unit: UnitName;
  isValid: boolean;
  describedBy: string;
  onAmountChange: (amount: string) => void;
  onUnitChange: (unit: UnitName) => void;
}) {
  const name = useId();
  const largest = MAX_LIFETIME_MINUTES / UNITS.find((option) => option.name === unit)!.minutes;
  const current = Number(amount) || 0;

  function step(by: 1 | -1) {
    // Goes to the next whole number, so 1.5 becomes 2 or 1.
    const next = by > 0 ? Math.floor(current) + 1 : Math.ceil(current) - 1;
    onAmountChange(String(Math.min(largest, Math.max(1, next))));
  }

  return (
    <>
      <div className="stepper" data-invalid={!isValid}>
        <button
          type="button"
          aria-label="Less time"
          disabled={current <= 1}
          onClick={() => step(-1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9" />
          </svg>
        </button>
        <input
          ref={ref}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          role="spinbutton"
          aria-label="How long"
          aria-valuemin={1}
          aria-valuemax={largest}
          aria-valuenow={current}
          aria-valuetext={`${amount} ${unit}`}
          aria-invalid={!isValid}
          aria-describedby={describedBy}
          maxLength={6}
          value={amount}
          onChange={(event) => onAmountChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            event.preventDefault();
            step(event.key === "ArrowUp" ? 1 : -1);
          }}
        />
        <button
          type="button"
          aria-label="More time"
          disabled={current >= largest}
          onClick={() => step(1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9M8 3.5v9" />
          </svg>
        </button>
      </div>
      <div role="radiogroup" aria-label="Unit of time" className="choices">
        {UNITS.map((option) => (
          <label key={option.name} className="choice">
            <input
              type="radio"
              name={name}
              value={option.name}
              checked={unit === option.name}
              onChange={() => onUnitChange(option.name)}
            />
            {option.name}
          </label>
        ))}
      </div>
    </>
  );
}
