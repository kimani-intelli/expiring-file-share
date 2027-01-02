import { expect, it } from "vitest";
import { splitText } from "./split-text";

it("wraps at spaces, and inside words that are too long", () => {
  expect(splitText("one two three", 8, 10)).toEqual([["one two", "three"]]);
  expect(splitText("abcdefghij", 4, 10)).toEqual([["abcd", "efgh", "ij"]]);
});

it("keeps empty lines and every kind of line ending", () => {
  expect(splitText("a\r\n\r\nb\rc", 10, 10)).toEqual([["a", "", "b", "c"]]);
});

it("starts a new sheet when one is full", () => {
  expect(splitText("1\n2\n3", 10, 2)).toEqual([["1", "2"], ["3"]]);
});

it("finishes on a line that starts with a long word after a space", () => {
  expect(splitText(" abcdefgh", 4, 10)).toEqual([[" abc", "defg", "h"]]);
});
