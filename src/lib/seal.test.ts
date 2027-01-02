import { expect, it } from "vitest";
import { createKey, seal } from "./seal";
import { unseal } from "./unseal";

const file = new TextEncoder().encode("Quarterly plan, draft 3");
const toBuffer = (bytes: Uint8Array) => new Uint8Array(bytes).buffer;

it("opens in the browser with the right key", async () => {
  const key = createKey();
  expect(await unseal(toBuffer(seal(file, key)), key)).toEqual(file);
});

it("doesn't open with another key", async () => {
  const sealed = seal(file, createKey());
  await expect(unseal(toBuffer(sealed), createKey())).rejects.toThrow();
});

it("doesn't open if a byte was changed", async () => {
  const key = createKey();
  const sealed = seal(file, key);
  sealed[20] ^= 1;
  await expect(unseal(toBuffer(sealed), key)).rejects.toThrow();
});

it("doesn't contain the original text", () => {
  expect(Buffer.from(seal(file, createKey())).includes("Quarterly")).toBe(false);
});
