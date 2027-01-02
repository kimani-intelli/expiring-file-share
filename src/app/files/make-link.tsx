"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { canView } from "@/lib/file-rules";
import { getExpiry, parseLifetime, PRESETS, UNITS, type UnitName } from "@/lib/lifetimes";
import { useNow } from "@/lib/use-now";

const endFormat: Intl.DateTimeFormatOptions = {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

/** Picks how long a link lasts. A preset makes it at once, and custom asks first. */
export function MakeLink({
  fileName,
  isOpen,
  making,
  onMake,
}: {
  fileName: string;
  isOpen: boolean;
  /** The lifetime being made right now, in minutes. */
  making: number | null;
  onMake: (minutes: number, isViewOnly: boolean) => void;
}) {
  const id = useId();
  const firstRef = useRef<HTMLButtonElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const [isViewOnly, setIsViewOnly] = useState(false);
  const [isCustom, setIsCustom] = useState(false);
  const [amount, setAmount] = useState("30");
  const [unit, setUnit] = useState<UnitName>("minutes");
  const now = useNow();
  const minutes = parseLifetime(amount, unit);
  const make = (lifetime: number) => onMake(lifetime, isViewOnly);

  useEffect(() => {
    if (isOpen) firstRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    if (isCustom) amountRef.current?.select();
  }, [isCustom]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (minutes === null) amountRef.current?.focus();
    else make(minutes);
  }

  return (
    <div role="group" aria-label={`Make a link to ${fileName}`}>
      <div className="make-link">
        <p>Make a link that lasts</p>
        <div className="make-link-choices">
          {PRESETS.map((preset, index) => (
            <button
              key={preset.minutes}
              ref={index === 0 ? firstRef : undefined}
              type="button"
              disabled={making !== null}
              onClick={() => make(preset.minutes)}
              className="btn btn-night btn-small"
            >
              {making === preset.minutes && !isCustom ? "Making it..." : preset.label}
            </button>
          ))}
          <button
            type="button"
            aria-expanded={isCustom}
            aria-controls={`${id}-custom`}
            disabled={making !== null}
            onClick={() => setIsCustom(!isCustom)}
            className="btn btn-night btn-small"
          >
            Custom
          </button>
        </div>
      </div>

      <div id={`${id}-custom`} className="unfold" data-open={isCustom} inert={!isCustom}>
        <form onSubmit={submit} noValidate>
          <div className="custom-time">
            <input
              ref={amountRef}
              type="number"
              inputMode="decimal"
              min={1}
              step="any"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              aria-label="How long"
              aria-invalid={minutes === null}
              aria-describedby={`${id}-end`}
              className="field-dark w-20 tabular-nums"
            />
            <select
              value={unit}
              onChange={(event) => setUnit(event.target.value as UnitName)}
              aria-label="Unit of time"
              className="field-dark"
            >
              {UNITS.map(({ name }) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={making !== null}
              className="btn btn-ivory btn-small"
            >
              {making !== null && isCustom ? "Making it..." : "Make link"}
            </button>
            <p
              id={`${id}-end`}
              role="status"
              className={minutes === null ? "font-semibold text-accent" : "text-ivory-soft"}
            >
              {minutes === null
                ? "Pick a time from 1 minute to 7 days."
                : now && `Ends ${getExpiry(minutes, now).toLocaleString("en", endFormat)}`}
            </p>
          </div>
        </form>
      </div>

      {canView(fileName) ? (
        <label className="self-destruct">
          <input
            type="checkbox"
            role="switch"
            checked={isViewOnly}
            disabled={making !== null}
            onChange={(event) => setIsViewOnly(event.target.checked)}
          />
          <span>
            <span className="font-semibold">Self-destruct</span>
            <span className="block text-ivory-soft">
              They can look at it but not download it, and it falls apart when the time is up.
            </span>
          </span>
        </label>
      ) : (
        <p className="pt-4 text-ivory-soft">
          Images, PDFs and text files can also self-destruct. This type can only be downloaded.
        </p>
      )}
    </div>
  );
}
