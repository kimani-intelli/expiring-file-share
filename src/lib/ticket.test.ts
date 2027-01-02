import { describe, expect, it } from "vitest";
import { LINK_LIFETIMES } from "./share-links";
import { formatTimeLeft, getStubsLeft, getTicket, TICKETS } from "./ticket";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const start = new Date("2027-01-02T12:00:00Z");
const after = (ms: number) => new Date(start.getTime() + ms);

it("draws every lifetime an owner can pick, at its full length", () => {
  const drawn = Object.fromEntries(
    TICKETS.map(({ value, stubs, stubMs }) => [value, stubs * stubMs]),
  );
  expect(drawn).toEqual(LINK_LIFETIMES);
});

it("finds the ticket even if the two clocks differ slightly", () => {
  expect(getTicket(start, after(24 * HOUR + 30_000)).value).toBe("24h");
  expect(getTicket(start, after(HOUR - 30_000)).value).toBe("1h");
});

describe("getStubsLeft", () => {
  const ticket = getTicket(start, after(24 * HOUR));
  const expiresAt = after(24 * HOUR);

  it.each([
    ["full at the start", 0, 24],
    ["loses a stub when an hour is over", HOUR, 23],
    ["keeps the last stub until the end", 24 * HOUR - 1, 1],
    ["empty when it expires", 24 * HOUR, 0],
    ["never goes below zero", 30 * HOUR, 0],
    ["never goes above full", -HOUR, 24],
  ])("%s", (_, elapsed, left) => {
    expect(getStubsLeft(ticket, expiresAt, after(elapsed))).toBe(left);
  });
});

describe("formatTimeLeft", () => {
  it.each([
    [0, "Expired"],
    [30_000, "Less than a minute left"],
    [MINUTE, "1 minute left"],
    [HOUR - 1, "59 minutes left"],
    [24 * HOUR, "24 hours left"],
    [7 * 24 * HOUR - 1, "6 days left"],
  ])("%i ms", (ms, text) => {
    expect(formatTimeLeft(ms)).toBe(text);
  });
});
