"use server";

import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { db, withTransaction } from "@/lib/db";
import { checkFile } from "@/lib/file-rules";
import { deleteFile, getFile, isUuid, saveFile } from "@/lib/files";
import { getExpiry, isLifetime } from "@/lib/lifetimes";
import { createLink, revokeLink } from "@/lib/links";
import { routes } from "@/lib/routes";
import { createLinkToken } from "@/lib/share-links";
import {
  createUploadTarget,
  getStoragePath,
  getStoredSize,
  removeStoredFile,
  type UploadTarget,
} from "@/lib/storage";
import {
  claimUpload,
  listAbandonedUploads,
  reserveUpload,
} from "@/lib/uploads";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Step 1 of an upload: check the file and allow one upload to the bucket. */
export async function prepareUpload(input: {
  name: string;
  size: number;
}): Promise<Result<{ fileId: string; target: UploadTarget }>> {
  const { userId } = await auth.protect();

  const size = Number(input?.size);
  const check = checkFile({ name: String(input?.name ?? ""), size });
  if (!check.ok) return check;

  await clearAbandonedUploads(userId);

  const fileId = randomUUID();
  const reserved = await withTransaction((tx) => reserveUpload(tx, userId, fileId, size));
  if (!reserved) {
    return { ok: false, error: "You don't have enough storage left for this file." };
  }

  const target = await createUploadTarget(
    getStoragePath(userId, fileId),
    check.mimeType,
    size,
  );
  return { ok: true, fileId, target };
}

/** Step 2: once the bucket has the file, add it to the user's list. */
export async function finishUpload(input: {
  fileId: string;
  name: string;
}): Promise<Result> {
  const { userId } = await auth.protect();
  if (!isUuid(input?.fileId)) return { ok: false, error: "Upload not found." };

  // Ask the bucket for the size instead of trusting the browser.
  const storagePath = getStoragePath(userId, input.fileId);
  const size = await getStoredSize(storagePath);
  if (size === null) return { ok: false, error: "Upload not found." };

  const check = checkFile({ name: String(input.name ?? ""), size });
  if (!check.ok) return check;

  const saved = await withTransaction(async (tx) => {
    // No reservation means it was already saved, or was cleared as abandoned.
    if (!(await claimUpload(tx, userId, input.fileId))) {
      return (await getFile(tx, userId, input.fileId)) !== null;
    }
    await saveFile(tx, {
      id: input.fileId,
      userId,
      name: check.name,
      storagePath,
      sizeBytes: size,
      mimeType: check.mimeType,
    });
    return true;
  });
  if (!saved) return { ok: false, error: "Upload not found." };

  revalidatePath(routes.files);
  return { ok: true };
}

/** Frees the space held by uploads that were started but never finished. */
async function clearAbandonedUploads(userId: string): Promise<void> {
  for (const fileId of await listAbandonedUploads(db, userId)) {
    // Claiming first means an upload that finishes now is kept, not deleted.
    await withTransaction(async (tx) => {
      if (await claimUpload(tx, userId, fileId)) {
        await removeStoredFile(getStoragePath(userId, fileId));
      }
    });
  }
}

export async function removeFile(fileId: string): Promise<Result> {
  const { userId } = await auth.protect();

  // If the bucket can't delete the file, the row comes back so the user can retry.
  const removed = await withTransaction(async (tx) => {
    const storagePath = await deleteFile(tx, userId, fileId);
    if (storagePath) await removeStoredFile(storagePath);
    return storagePath !== null;
  });

  revalidatePath(routes.files);
  return removed ? { ok: true } : { ok: false, error: "File not found." };
}

export async function shareFile(input: {
  fileId: string;
  minutes: number;
}): Promise<Result<{ token: string }>> {
  const { userId } = await auth.protect();
  if (!isLifetime(input?.minutes)) {
    return { ok: false, error: "Pick a time from 1 minute to 7 days." };
  }

  const token = createLinkToken();
  const created = await createLink(db, userId, {
    fileId: input.fileId,
    token,
    expiresAt: getExpiry(input.minutes, new Date()),
  });
  if (!created) return { ok: false, error: "File not found." };

  revalidatePath(routes.files);
  return { ok: true, token };
}

export async function turnOffLink(linkId: string): Promise<Result> {
  const { userId } = await auth.protect();
  const turnedOff = await revokeLink(db, userId, linkId);
  revalidatePath(routes.files);
  return turnedOff ? { ok: true } : { ok: false, error: "Link not found." };
}
