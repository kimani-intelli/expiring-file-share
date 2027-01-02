"use client";

import { useRef, useState, type DragEvent } from "react";
import { FileField } from "@/components/field/file-field";
import { UploadIcon } from "@/components/icons";
import { RollingNumber } from "@/components/rolling-number";
import { ACCEPTED_EXTENSIONS, checkFile } from "@/lib/file-rules";
import { finishUpload, prepareUpload } from "./actions";
import { sendFile } from "./send-file";

type Status =
  | { state: "idle" }
  | { state: "uploading"; name: string; progress: number }
  | { state: "done" | "error"; message: string };

export function UploadForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [isOver, setIsOver] = useState(false);
  const isUploading = status.state === "uploading";

  async function upload(file: File | undefined) {
    if (!file || isUploading) return;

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
    // Lets the same file be picked again after an error.
    if (inputRef.current) inputRef.current.value = "";
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setIsOver(false);
    void upload(event.dataTransfer.files[0]);
  }

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false);
      }}
      onDrop={drop}
      data-over={isOver}
      className="tray panel on-dark"
    >
      <div className="tray-words">
        {isUploading ? (
          <div key="busy" className="fade-in">
            <p className="tray-percent">
              <RollingNumber value={Math.min(99, Math.round(status.progress * 100))} />
              <span aria-hidden="true">%</span>
            </p>
            <p className="mt-3 truncate text-lg">{status.name}</p>
            <progress
              aria-label={`Uploading ${status.name}`}
              value={status.progress}
              className="sr-only"
            />
          </div>
        ) : (
          <div key="ready" className="fade-in">
            <p className="title">
              {isOver ? (
                "Let go to upload."
              ) : (
                <>
                  <span className="pointer-coarse:hidden">Drop a file here.</span>
                  <span className="hidden pointer-coarse:inline">Add a file.</span>
                </>
              )}
            </p>
            <p id="file-help" className="mt-3 text-ivory-soft">
              Documents, images, text, CSV or ZIP, up to 50 MB.
            </p>
          </div>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          <label className="btn btn-ivory has-disabled:opacity-50" data-busy={isUploading}>
            <UploadIcon />
            {isUploading ? "Uploading..." : "Choose a file"}
            <input
              ref={inputRef}
              id="file"
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              aria-describedby="file-help"
              disabled={isUploading}
              onChange={(event) => upload(event.target.files?.[0])}
              className="sr-only"
            />
          </label>
          <p role="status" className="text-ivory-soft">
            {status.state === "done" && status.message}
          </p>
        </div>
        {status.state === "error" && (
          <p role="alert" className="mt-4 font-semibold text-accent">
            {status.message}
          </p>
        )}
      </div>
      {/* The page comes together as the file goes up. */}
      <FileField
        formed={isUploading ? 0.1 + status.progress * 0.9 : isOver ? 1 : 0.84}
        className="tray-field"
      />
    </form>
  );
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
