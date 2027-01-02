import { describe, expect, it } from "vitest";
import { getExpiry, isLifetime, MAX_LIFETIME_MINUTES, parseLifetime, PRESETS } from "./lifetimes";

describe("isLifetime", () => {
  it.each([1, 45, MAX_LIFETIME_MINUTES])("accepts %s minutes", (minutes) => {
    expect(isLifetime(minutes)).toBe(true);
  });

  it.each([0, -5, 1.5, MAX_LIFETIME_MINUTES + 1, Infinity, NaN, "60", "never", null, undefined])(
    "rejects %s",
    (minutes) => {
      expect(isLifetime(minutes)).toBe(false);
    },
  );

  it("accepts every preset", () => {
    expect(PRESETS.every(({ minutes }) => isLifetime(minutes))).toBe(true);
  });
});

describe("parseLifetime", () => {
  it.each([
    ["45", "minutes", 45],
    ["1.5", "hours", 90],
    ["1.1", "hours", 66],
    ["7", "days", MAX_LIFETIME_MINUTES],
  ] as const)("reads %s %s", (amount, unit, minutes) => {
    expect(parseLifetime(amount, unit)).toBe(minutes);
  });

  it.each([
    ["", "minutes"],
    ["0", "minutes"],
    ["-1", "hours"],
    ["8", "days"],
    ["soon", "hours"],
  ] as const)("rejects %j %s", (amount, unit) => {
    expect(parseLifetime(amount, unit)).toBeNull();
  });
});

describe("getExpiry", () => {
  it("adds the minutes to the current time", () => {
    const now = new Date("2027-01-01T12:00:00Z");
    expect(getExpiry(90, now).toISOString()).toBe("2027-01-01T13:30:00.000Z");
  });
});
