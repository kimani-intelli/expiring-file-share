import { randomBytes } from "node:crypto";

export type LinkStatus = "active" | "expired" | "revoked";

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
