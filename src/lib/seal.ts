import { createCipheriv, randomBytes } from "node:crypto";

const KEY_BYTES = 32;
const NONCE_BYTES = 12;

export function createKey(): string {
  return randomBytes(KEY_BYTES).toString("base64url");
}

/**
 * Encrypts a file with AES-256-GCM. The result is the nonce, the encrypted bytes
 * and then the tag, which is the order that `unseal` in the browser expects.
 */
export function seal(file: Uint8Array, key: string): Uint8Array {
  const nonce = randomBytes(NONCE_BYTES);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(key, "base64url"), nonce);
  return Buffer.concat([nonce, cipher.update(file), cipher.final(), cipher.getAuthTag()]);
}
