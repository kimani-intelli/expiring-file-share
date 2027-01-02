import { expect, it } from "vitest";
import { getWear } from "./wear";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

it.each([
  ["a week link with an hour left", 60 * MINUTE, 7 * DAY, 0],
  ["a week link with two minutes left", 2 * MINUTE, 7 * DAY, 0],
  ["a one minute link that just started", MINUTE, MINUTE, 0],
  ["any link at the end", 0, MINUTE, 1],
  ["any link past the end", -500, DAY, 1],
])("%s", (_, msLeft, lifetime, wear) => {
  expect(getWear(msLeft, lifetime)).toBe(wear);
});

it("only ever goes up as time runs out", () => {
  const steps = [30, 20, 15, 10, 5, 1].map((seconds) => getWear(seconds * 1000, MINUTE));
  expect(steps).toEqual([...steps].sort((a, b) => a - b));
});
