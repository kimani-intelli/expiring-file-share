import { randomBytes } from "node:crypto";

const HOUR_MS = 60 * 60 * 1000;

/** The only lifetimes an owner can pick. A link can never be permanent. */
export const LINK_LIFETIMES = {
  "1h": HOUR_MS,
  "24h": 24 * HOUR_MS,
  "7d": 7 * 24 * HOUR_MS,
} as const;

export type LinkLifetime = keyof typeof LINK_LIFETIMES;

export const DEFAULT_LIFETIME: LinkLifetime = "24h";

export type LinkStatus = "active" | "expired" | "revoked";

export function isLinkLifetime(value: unknown): value is LinkLifetime {
  return typeof value === "string" && Object.hasOwn(LINK_LIFETIMES, value);
}

export function getExpiry(lifetime: LinkLifetime, now: Date): Date {
  return new Date(now.getTime() + LINK_LIFETIMES[lifetime]);
}

/** A link stops working at the exact moment it expires, not just after it. */
export function getLinkStatus(
  link: { expiresAt: Date; revoked: boolean },
  now: Date,
): LinkStatus {
  if (link.revoked) return "revoked";
  return now.getTime() < link.expiresAt.getTime() ? "active" : "expired";
}

/** 256 random bits, so links can't be guessed. */
export function createLinkToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isLinkToken(value: string): boolean {
  return /^[\w-]{43}$/.test(value);
}
