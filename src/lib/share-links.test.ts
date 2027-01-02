import { describe, expect, it } from "vitest";
import { createLinkToken, getLinkStatus, isLinkToken } from "./share-links";

const now = new Date("2027-01-01T12:00:00Z");

describe("getLinkStatus", () => {
  const at = (offsetMs: number) => new Date(now.getTime() + offsetMs);

  it("is active one millisecond before expiry", () => {
    expect(getLinkStatus({ expiresAt: at(1), revoked: false }, now)).toBe("active");
  });

  it("is expired at the exact expiry time", () => {
    expect(getLinkStatus({ expiresAt: at(0), revoked: false }, now)).toBe("expired");
  });

  it("is revoked even when it has not expired", () => {
    expect(getLinkStatus({ expiresAt: at(1000), revoked: true }, now)).toBe("revoked");
  });
});

describe("createLinkToken", () => {
  it("returns a different URL-safe token each time", () => {
    const first = createLinkToken();
    expect(first).toMatch(/^[\w-]{43}$/);
    expect(createLinkToken()).not.toBe(first);
    expect(isLinkToken(first)).toBe(true);
  });
});
