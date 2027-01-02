import { expect, it } from "vitest";
import { DROP_MS, getEnd, getFallMs } from "./fall";

const MINUTE = 60 * 1000;

it("falls for a third of a short link, and two minutes at most", () => {
  expect(getFallMs(MINUTE)).toBe(20_000);
  expect(getFallMs(60 * MINUTE)).toBe(2 * MINUTE);
  expect(getFallMs(7 * 24 * 60 * MINUTE)).toBe(2 * MINUTE);
});

it("ends when the time runs out", () => {
  expect(getEnd({ fallsAt: 1000, fallMs: 500, dropsAt: null })).toBe(1500);
});

it("ends early if the link is turned off", () => {
  expect(getEnd({ fallsAt: 90_000, fallMs: 500, dropsAt: 2000 })).toBe(2000 + DROP_MS);
});

it("never ends later than its time, even if it is turned off at the last moment", () => {
  expect(getEnd({ fallsAt: 1000, fallMs: 500, dropsAt: 1400 })).toBe(1500);
});

it("doesn't end on its own without a fall", () => {
  expect(getEnd({ fallsAt: Infinity, fallMs: 0, dropsAt: null })).toBe(Infinity);
});
