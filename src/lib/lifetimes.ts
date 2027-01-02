const MINUTE_MS = 60 * 1000;
const HOUR_MINUTES = 60;
const DAY_MINUTES = 24 * HOUR_MINUTES;

/** A link can never be permanent. The database enforces the longest one too. */
export const MAX_LIFETIME_MINUTES = 7 * DAY_MINUTES;

/** The common choices, in the order they are shown. */
export const PRESETS = [
  { label: "1 hour", minutes: HOUR_MINUTES },
  { label: "24 hours", minutes: DAY_MINUTES },
  { label: "7 days", minutes: MAX_LIFETIME_MINUTES },
] as const;

export const UNITS = [
  { name: "minutes", minutes: 1 },
  { name: "hours", minutes: HOUR_MINUTES },
  { name: "days", minutes: DAY_MINUTES },
] as const;

export type UnitName = (typeof UNITS)[number]["name"];

/** Anything from one minute to 7 days, in whole minutes. */
export function isLifetime(minutes: unknown): minutes is number {
  return (
    Number.isInteger(minutes) &&
    (minutes as number) >= 1 &&
    (minutes as number) <= MAX_LIFETIME_MINUTES
  );
}

/** Returns null if the text is not a lifetime a link can have. */
export function parseLifetime(amount: string, unit: UnitName): number | null {
  if (amount.trim() === "") return null;
  const size = UNITS.find(({ name }) => name === unit)!.minutes;
  // Rounding lets "1.1 hours" work, since computers store it slightly off.
  const minutes = Math.round(Number(amount) * size);
  return isLifetime(minutes) ? minutes : null;
}

export function getExpiry(minutes: number, now: Date): Date {
  return new Date(now.getTime() + minutes * MINUTE_MS);
}
