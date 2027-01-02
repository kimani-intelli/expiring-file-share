"use client";

import { useEffect, useRef, useState } from "react";
import { DarkHeader } from "@/components/dark-header";
import { FileField } from "@/components/field/file-field";
import { DownloadIcon } from "@/components/icons";
import { TimeScale } from "@/components/time-scale";
import { formatBytes } from "@/lib/file-rules";
import type { SharedFile } from "@/lib/links";
import { formatTimeLeft, getShareLeft } from "@/lib/time-left";
import { useNow } from "@/lib/use-now";
import { LinkGone } from "./link-gone";

const MARKS = 120;

export function SharedFileView({
  file,
  downloadUrl,
}: {
  file: Pick<SharedFile, "name" | "sizeBytes" | "createdAt" | "expiresAt">;
  downloadUrl: string;
}) {
  const now = useNow();
  const [isSending, setIsSending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const msLeft = now ? file.expiresAt.getTime() - now.getTime() : null;
  const shareLeft = now ? getShareLeft(file.createdAt, file.expiresAt, now) : 1;

  // The server checks again on download. This keeps an open tab honest.
  if (msLeft !== null && msLeft <= 0) return <LinkGone />;

  /** The page comes loose for a moment, then settles again. */
  function showSending() {
    setIsSending(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsSending(false), 650);
  }

  return (
    <div className="shared starts-dark">
      <DarkHeader />
      <div className="wrap shared-main">
        <div className="shared-words">
          <h1 className="shared-name">{file.name}</h1>
          <p className="mt-4 text-lg text-ivory-soft">{formatBytes(file.sizeBytes)}</p>
          <a href={downloadUrl} onClick={showSending} className="btn btn-ivory mt-8">
            <DownloadIcon />
            Download
          </a>
          <p className="mt-6 text-[0.9375rem] text-ivory-soft">
            Only download files from people you trust.
          </p>
        </div>
        <FileField
          spent={1 - shareLeft}
          formed={isSending ? 0.55 : 1}
          className="shared-field"
        />
      </div>
      <div className="wrap shared-time">
        <TimeScale shareLeft={shareLeft} marks={MARKS} />
        <p className="mt-4 min-h-6 font-medium tabular-nums">
          {msLeft !== null && formatTimeLeft(msLeft)}
        </p>
      </div>
    </div>
  );
}
