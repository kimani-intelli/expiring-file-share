"use client";

import { FileType } from "@/components/file-type";
import { DownloadIcon } from "@/components/icons";
import { TimeScale } from "@/components/time-scale";
import { formatBytes } from "@/lib/file-rules";
import type { SharedFile } from "@/lib/links";
import { formatTimeLeft, getShareLeft } from "@/lib/time-left";
import { useNow } from "@/lib/use-now";
import { LinkGone } from "./link-gone";

export function SharedCard({
  file,
  downloadUrl,
}: {
  file: Pick<SharedFile, "name" | "sizeBytes" | "createdAt" | "expiresAt">;
  downloadUrl: string;
}) {
  const now = useNow();
  const msLeft = now ? file.expiresAt.getTime() - now.getTime() : null;

  // The server checks again on download. This keeps an open tab honest.
  if (msLeft !== null && msLeft <= 0) return <LinkGone />;

  return (
    <div className="wrap shared">
      <div className="shared-card">
        <FileType name={file.name} />
        <h1 className="mt-6 text-2xl leading-tight font-semibold tracking-[-0.028em] break-words sm:text-3xl">
          {file.name}
        </h1>
        <p className="mt-2 text-ink-soft">{formatBytes(file.sizeBytes)}</p>
        <a href={downloadUrl} className="btn btn-ink mt-7 w-full">
          <DownloadIcon />
          Download
        </a>
        <TimeScale
          shareLeft={now ? getShareLeft(file.createdAt, file.expiresAt, now) : 1}
          className="mt-9"
        />
        <p className="mt-3 min-h-6 font-medium tabular-nums">
          {msLeft !== null && formatTimeLeft(msLeft)}
        </p>
      </div>
      <p className="mt-6 text-center text-ink-soft">Only download files from people you trust.</p>
    </div>
  );
}
