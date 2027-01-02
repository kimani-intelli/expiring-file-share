const LONGEST_FALL_MS = 2 * 60 * 1000;

/** The last third of a short link, or the last two minutes of a longer one. */
export function getFallMs(lifetimeMs: number): number {
  return Math.min(LONGEST_FALL_MS, lifetimeMs / 3);
}

/** When a file starts to fall apart, when its last grain comes loose, and why. */
export interface Ending {
  /** When the time starts to run out. Infinity if the file doesn't fall slowly. */
  fallsAt: number;
  fallMs: number;
  /** When the file was let go all at once, or null. */
  dropsAt: number | null;
}

/** How long a file takes to come apart when it goes all at once. */
export const DROP_MS = 1500;

/** The moment nothing of the file is left in place. */
export function getEnd({ fallsAt, fallMs, dropsAt }: Ending): number {
  return Math.min(fallsAt + fallMs, dropsAt === null ? Infinity : dropsAt + DROP_MS);
}
