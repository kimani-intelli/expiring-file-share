"use server";

import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { db, withTransaction } from "@/lib/db";
import { checkFile } from "@/lib/file-rules";
import { deleteFile, isUuid, saveFile } from "@/lib/files";
import { createLink, revokeLink } from "@/lib/links";
import { routes } from "@/lib/routes";
import { createLinkToken, getExpiry, isLinkLifetime } from "@/lib/share-links";
import {
  createUploadTarget,
  getStoragePath,
  getStoredSize,
  removeStoredFile,
  type UploadTarget,
} from "@/lib/storage";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Step 1 of an upload: check the file and allow one upload to the bucket. */
export async function prepareUpload(input: {
  name: string;
  size: number;
}): Promise<Result<{ fileId: string; target: UploadTarget }>> {
  const { userId } = await auth.protect();

  const check = checkFile({ name: String(input?.name ?? ""), size: Number(input?.size) });
  if (!check.ok) return check;

  const fileId = randomUUID();
  const target = await createUploadTarget(getStoragePath(userId, fileId), check.mimeType);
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

  await saveFile(db, {
    id: input.fileId,
    userId,
    name: check.name,
    storagePath,
    sizeBytes: size,
    mimeType: check.mimeType,
  });
  revalidatePath(routes.files);
  return { ok: true };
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
  lifetime: string;
}): Promise<Result<{ token: string }>> {
  const { userId } = await auth.protect();
  if (!isLinkLifetime(input?.lifetime)) {
    return { ok: false, error: "Choose how long the link should last." };
  }

  const token = createLinkToken();
  const created = await createLink(db, userId, {
    fileId: input.fileId,
    token,
    expiresAt: getExpiry(input.lifetime, new Date()),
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
