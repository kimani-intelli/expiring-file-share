import type { LinkLifetime } from "./share-links";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface TicketPlan {
  value: LinkLifetime;
  label: string;
  stubs: number;
  stubMs: number;
}

/** How each lifetime is drawn: one stub per 5 minutes, per hour or per day. */
export const TICKETS: readonly TicketPlan[] = [
  { value: "1h", label: "1 hour", stubs: 12, stubMs: 5 * MINUTE_MS },
  { value: "24h", label: "24 hours", stubs: 24, stubMs: HOUR_MS },
  { value: "7d", label: "7 days", stubs: 7, stubMs: DAY_MS },
];

/** Picks the ticket closest to how long the link was made to last. */
export function getTicket(createdAt: Date, expiresAt: Date): TicketPlan {
  const lifetime = expiresAt.getTime() - createdAt.getTime();
  const gap = ({ stubs, stubMs }: TicketPlan) => Math.abs(stubs * stubMs - lifetime);
  return TICKETS.reduce((best, ticket) => (gap(ticket) < gap(best) ? ticket : best));
}

/** Stubs still on the ticket. The last one stays until the link expires. */
export function getStubsLeft(ticket: TicketPlan, expiresAt: Date, now: Date): number {
  const left = Math.ceil((expiresAt.getTime() - now.getTime()) / ticket.stubMs);
  return Math.min(ticket.stubs, Math.max(0, left));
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
