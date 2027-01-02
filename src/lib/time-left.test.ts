import { describe, expect, it } from "vitest";
import { LINK_LIFETIMES } from "./share-links";
import { formatTimeLeft, getShareLeft, LIFETIMES } from "./time-left";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const start = new Date("2027-01-02T12:00:00Z");
const after = (ms: number) => new Date(start.getTime() + ms);

it("offers every lifetime the server accepts, at the same length", () => {
  const offered = Object.fromEntries(LIFETIMES.map(({ value, ms }) => [value, ms]));
  expect(offered).toEqual(LINK_LIFETIMES);
});

describe("getShareLeft", () => {
  it.each([
    ["full when the link is new", 0, 1],
    ["half at the halfway point", 12 * HOUR, 0.5],
    ["empty when it expires", DAY, 0],
    ["never below empty", 2 * DAY, 0],
    ["never above full if the clocks differ", -MINUTE, 1],
  ])("%s", (_, elapsed, share) => {
    expect(getShareLeft(start, after(DAY), after(elapsed))).toBe(share);
  });

  it("treats a link with no lifetime as expired", () => {
    expect(getShareLeft(start, start, start)).toBe(0);
  });
});

describe("formatTimeLeft", () => {
  it.each([
    [0, "Expired"],
    [30_000, "Less than a minute left"],
    [MINUTE, "1 minute left"],
    [HOUR - 1, "59 minutes left"],
    [DAY, "24 hours left"],
    [7 * DAY - 1, "6 days left"],
  ])("%i ms", (ms, text) => {
    expect(formatTimeLeft(ms)).toBe(text);
  });
});
