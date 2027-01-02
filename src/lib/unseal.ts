const NONCE_BYTES = 12;

/** Decrypts a copy in the browser. Throws if the key is wrong or the copy changed. */
export async function unseal(
  sealed: ArrayBuffer,
  key: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const raw = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (character) =>
    character.charCodeAt(0),
  );
  const imported = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  raw.fill(0);
  const file = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(sealed, 0, NONCE_BYTES) },
    imported,
    new Uint8Array(sealed, NONCE_BYTES),
  );
  return new Uint8Array(file);
}
