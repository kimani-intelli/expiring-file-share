"use client";

import { useRef, useState, type FormEvent } from "react";
import { ACCEPTED_EXTENSIONS, checkFile } from "@/lib/file-rules";
import { finishUpload, prepareUpload } from "./actions";

type Status =
  | { state: "idle" | "uploading" }
  | { state: "done" | "error"; message: string };

export function UploadForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const isUploading = status.state === "uploading";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) return;

    setStatus({ state: "uploading" });
    try {
      await uploadFile(file);
      if (inputRef.current) inputRef.current.value = "";
      setStatus({ state: "done", message: `${file.name} was uploaded.` });
    } catch (error) {
      setStatus({
        state: "error",
        message: error instanceof UploadError ? error.message : "Upload failed. Try again.",
      });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-md border border-neutral-200 p-6">
      <label htmlFor="file" className="font-medium">
        Choose a file
      </label>
      <p id="file-help" className="mt-1 text-sm text-neutral-600">
        Documents, images, text, CSV or ZIP, up to 50 MB.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <input
          ref={inputRef}
          id="file"
          type="file"
          required
          accept={ACCEPTED_EXTENSIONS}
          aria-describedby="file-help"
          disabled={isUploading}
          className="min-w-0 max-w-full"
        />
        <button
          type="submit"
          disabled={isUploading}
          className="rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-60"
        >
          {isUploading ? "Uploading..." : "Upload"}
        </button>
      </div>
      <p role="status" className="mt-3 text-sm">
        {status.state === "done" && status.message}
      </p>
      {status.state === "error" && (
        <p role="alert" className="text-sm text-red-700">
          {status.message}
        </p>
      )}
    </form>
  );
}

/** An error whose message is safe to show to the user. */
class UploadError extends Error {}

async function uploadFile(file: File): Promise<void> {
  // The server checks again. This only saves the user a wait.
  const check = checkFile(file);
  if (!check.ok) throw new UploadError(check.error);

  const prepared = await prepareUpload({ name: file.name, size: file.size });
  if (!prepared.ok) throw new UploadError(prepared.error);

  const body = new FormData();
  for (const [key, value] of Object.entries(prepared.target.fields)) {
    body.append(key, value);
  }
  // The bucket ignores any field that comes after the file.
  body.append("file", file);

  const response = await fetch(prepared.target.url, { method: "POST", body });
  if (!response.ok) throw new UploadError("The file could not be stored. Try again.");

  const finished = await finishUpload({ fileId: prepared.fileId, name: file.name });
  if (!finished.ok) throw new UploadError(finished.error);
}
