"use client";

import { useEffect, useRef, useState } from "react";
import { DarkHeader } from "@/components/dark-header";
import { UploadIcon } from "@/components/icons";
import { RollingNumber } from "@/components/rolling-number";
import { ACCEPTED_EXTENSIONS, formatBytes, MAX_USER_BYTES } from "@/lib/file-rules";
import type { StoredFile } from "@/lib/files";
import type { ShareLink } from "@/lib/links";
import { useNow } from "@/lib/use-now";
import { FileRow } from "./file-row";
import { FilesField } from "./files-field";
import { usePageDrop } from "./use-page-drop";
import { useUpload } from "./use-upload";

const SNAP_MS = 2600;

export function FilesView({
  files,
  links,
  storageUsed,
}: {
  files: Pick<StoredFile, "id" | "name" | "sizeBytes" | "createdAt">[];
  links: ShareLink[];
  storageUsed: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const snapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [isSnapping, setIsSnapping] = useState(false);
  const { status, upload } = useUpload();
  const isOver = usePageDrop(upload);
  const now = useNow();
  useEffect(() => () => clearTimeout(snapTimer.current), []);

  const isUploading = status.state === "uploading";
  const liveLinks = now ? links.filter((link) => link.expiresAt > now) : links;
  const nextLink = liveLinks.reduce<ShareLink | null>(
    (next, link) => (!next || link.expiresAt < next.expiresAt ? link : next),
    null,
  );
  const nextFile = files.find((file) => file.id === nextLink?.fileId);

  function showSnap() {
    setIsSnapping(true);
    clearTimeout(snapTimer.current);
    snapTimer.current = setTimeout(() => setIsSnapping(false), SNAP_MS);
  }

  return (
    <main id="main" className="files-page on-dark starts-dark" data-over={isOver}>
      <DarkHeader />
      <div className="wrap">
        <div className="files-top">
          <div className="files-words">
            <h1 className="display">My files</h1>

            {isUploading ? (
              <div key="busy" className="files-status fade-in">
                <p className="files-percent">
                  <RollingNumber value={Math.min(99, Math.round(status.progress * 100))} />
                  <span aria-hidden="true">%</span>
                </p>
                <p className="mt-2 truncate text-lg">{status.name}</p>
                <progress
                  aria-label={`Uploading ${status.name}`}
                  value={status.progress}
                  className="sr-only"
                />
              </div>
            ) : (
              <div key="ready" className="files-status fade-in">
                <p className="text-xl">
                  {isOver ? (
                    "Let go to upload."
                  ) : (
                    <>
                      <span className="pointer-coarse:hidden">Drop a file anywhere.</span>
                      <span className="hidden pointer-coarse:inline">Add a file to share.</span>
                    </>
                  )}
                </p>
                <p id="file-help" className="mt-1.5 text-ivory-soft">
                  Documents, images, text, CSV or ZIP, up to 50 MB.
                </p>
                <label className="btn btn-ivory mt-6">
                  <UploadIcon />
                  Choose a file
                  <input
                    ref={inputRef}
                    id="file"
                    type="file"
                    accept={ACCEPTED_EXTENSIONS}
                    aria-describedby="file-help"
                    onChange={async (event) => {
                      await upload(event.target.files?.[0]);
                      // Lets the same file be picked again after an error.
                      if (inputRef.current) inputRef.current.value = "";
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            )}
            <p role="status" className="mt-4 min-h-6 text-ivory-soft">
              {status.state === "done" && status.message}
            </p>
            {status.state === "error" && (
              <p role="alert" className="font-semibold text-accent">
                {status.message}
              </p>
            )}
          </div>

          <div className="min-w-0">
            <FilesField
              nextLink={nextLink}
              progress={isUploading ? status.progress : null}
              isOver={isOver}
              isSnapping={isSnapping}
            />
            <p className="files-next" data-shown={Boolean(nextFile) && !isUploading}>
              {nextFile && (
                <>
                  Next to expire: <span className="text-ivory">{nextFile.name}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {files.length > 0 ? (
          <ul
            className="files"
            onPointerMove={(event) => {
              // The list lights up around the pointer.
              const box = event.currentTarget.getBoundingClientRect();
              event.currentTarget.style.setProperty("--x", `${event.clientX - box.left}px`);
              event.currentTarget.style.setProperty("--y", `${event.clientY - box.top}px`);
            }}
          >
            {files.map((file, index) => (
              <FileRow
                key={file.id}
                file={file}
                order={index}
                links={liveLinks.filter((link) => link.fileId === file.id)}
                onTurnOff={showSnap}
              />
            ))}
          </ul>
        ) : (
          <p className="files-empty">Files you add will show up here, ready to share.</p>
        )}

        <div className="files-storage">
          <p id="storage" className="tabular-nums">
            {formatBytes(storageUsed)} of {formatBytes(MAX_USER_BYTES)} used
          </p>
          <meter
            aria-labelledby="storage"
            max={MAX_USER_BYTES}
            high={MAX_USER_BYTES * 0.9}
            value={storageUsed}
            className="bar"
          />
        </div>
      </div>
    </main>
  );
}
