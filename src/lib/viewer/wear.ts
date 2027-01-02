const LONGEST_FALL_MS = 2 * 60 * 1000;

/**
 * How far a file has fallen apart, from 0 to 1. It stays whole until the last
 * third of a short link, or the last two minutes of a longer one.
 */
export function getWear(msLeft: number, lifetimeMs: number): number {
  const fall = Math.min(LONGEST_FALL_MS, lifetimeMs / 3);
  if (msLeft >= fall) return 0;
  // Slow at first, so the file can still be read for most of it.
  return Math.min(1, 1 - Math.max(0, msLeft) / fall) ** 1.6;
}
