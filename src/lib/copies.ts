import { randomUUID } from "node:crypto";
import { db } from "./db";
import type { StoredFile } from "./files";
import { getExpiry } from "./lifetimes";
import { createLink, destroyEndedKeys, forgetCopy } from "./links";
import { createKey, seal } from "./seal";
import { getStoragePath, readStoredFile, removeStoredFile, writeStoredFile } from "./storage";

/** Makes a view-only link with its own encrypted copy of the file. */
export async function makeCopy(
  userId: string,
  file: StoredFile,
  link: { token: string; minutes: number },
): Promise<void> {
  const copy = { path: getStoragePath(userId, randomUUID()), key: createKey() };
  await writeStoredFile(copy.path, seal(await readStoredFile(file.storagePath), copy.key));

  // The time starts now, so a large file doesn't lose any of it.
  const expiresAt = getExpiry(link.minutes, new Date());
  const created = await createLink(db, userId, {
    fileId: file.id,
    token: link.token,
    expiresAt,
    copy,
  }).catch(() => false);
  if (!created) {
    await removeStoredFile(copy.path);
    throw new Error("The view-only link could not be saved.");
  }
}

/**
 * Destroys the copy behind every view-only link that has ended. The key goes
 * first. If the bucket fails after that, the copy is unreadable and the next
 * clean-up deletes it.
 */
export async function destroyEndedCopies(): Promise<void> {
  const ended = await destroyEndedKeys(db);
  const results = await Promise.allSettled(
    ended.map(async ({ linkId, path }) => {
      await removeStoredFile(path);
      await forgetCopy(db, linkId);
    }),
  );
  for (const result of results) {
    if (result.status === "rejected") console.error("A copy was not deleted:", result.reason);
  }
}
