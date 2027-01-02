const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** How much of a link's life is left, from 1 when it is new to 0 when it expires. */
export function getShareLeft(createdAt: Date, expiresAt: Date, now: Date): number {
  const lifetime = expiresAt.getTime() - createdAt.getTime();
  if (lifetime <= 0) return 0;
  return Math.min(1, Math.max(0, (expiresAt.getTime() - now.getTime()) / lifetime));
}

/** Rounds down, so a visitor never expects more time than there is. */
export function formatTimeLeft(ms: number): string {
  if (ms <= 0) return "Expired";
  if (ms < MINUTE_MS) return "Less than a minute left";
  if (ms < HOUR_MS) return `${count(ms / MINUTE_MS, "minute")} left`;
  if (ms < 2 * DAY_MS) return `${count(ms / HOUR_MS, "hour")} left`;
  return `${count(ms / DAY_MS, "day")} left`;
}

function count(amount: number, unit: string): string {
  const whole = Math.floor(amount);
  return `${whole} ${unit}${whole === 1 ? "" : "s"}`;
}
