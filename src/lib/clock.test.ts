import { expect, it } from "vitest";
import { formatClock } from "./clock";

const SECOND = 1000;
const HOUR = 3600 * SECOND;

it.each([
  [0, "00:00:00"],
  [-SECOND, "00:00:00"],
  [1, "00:00:01"],
  [HOUR - SECOND, "00:59:59"],
  [24 * HOUR - SECOND, "23:59:59"],
  [24 * HOUR, "1d 00:00:00"],
  [7 * 24 * HOUR - SECOND, "6d 23:59:59"],
])("shows %i ms as %s", (ms, text) => {
  expect(formatClock(ms)).toBe(text);
});
