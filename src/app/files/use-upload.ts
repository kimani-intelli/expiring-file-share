"use client";

import { useState } from "react";
import { checkFile } from "@/lib/file-rules";
import { finishUpload, prepareUpload } from "./actions";
import { sendFile } from "./send-file";

export type UploadStatus =
  | { state: "idle" }
  | { state: "uploading"; name: string; progress: number }
  | { state: "done" | "error"; message: string };

export function useUpload() {
  const [status, setStatus] = useState<UploadStatus>({ state: "idle" });

  async function upload(file: File | undefined) {
    if (!file || status.state === "uploading") return;

    const showProgress = (progress: number) =>
      setStatus({ state: "uploading", name: file.name, progress });
    showProgress(0);
    try {
      await uploadFile(file, showProgress);
      setStatus({ state: "done", message: `${file.name} was added.` });
    } catch (error) {
      setStatus({
        state: "error",
        message: error instanceof UploadError ? error.message : "Upload failed. Try again.",
      });
    }
  }

  return { status, upload };
}

/** An error whose message is safe to show to the user. */
class UploadError extends Error {}

async function uploadFile(file: File, onProgress: (share: number) => void): Promise<void> {
  // The server checks again. This only saves the user a wait.
  const check = checkFile(file);
  if (!check.ok) throw new UploadError(check.error);

  const prepared = await prepareUpload({ name: file.name, size: file.size });
  if (!prepared.ok) throw new UploadError(prepared.error);

  const stored = await sendFile(prepared.target, file, onProgress);
  if (!stored) throw new UploadError("The file could not be stored. Try again.");

  const finished = await finishUpload({ fileId: prepared.fileId, name: file.name });
  if (!finished.ok) throw new UploadError(finished.error);
}
