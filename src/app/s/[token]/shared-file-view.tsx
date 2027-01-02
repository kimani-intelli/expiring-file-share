"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DarkHeader } from "@/components/dark-header";
import { FileField } from "@/components/field/file-field";
import { DownloadIcon } from "@/components/icons";
import { TimeScale } from "@/components/time-scale";
import { canView, formatBytes } from "@/lib/file-rules";
import type { SharedFile } from "@/lib/links";
import { formatTimeLeft, getShareLeft } from "@/lib/time-left";
import { useNow } from "@/lib/use-now";
import { isStillLive, openFile, type Opened } from "@/lib/viewer/open-file";
import { FileViewer } from "./file-viewer";
import { LinkGone } from "./link-gone";

const MARKS = 120;

export function SharedFileView({
  file,
  linkUrl,
}: {
  file: Pick<SharedFile, "name" | "sizeBytes" | "createdAt" | "expiresAt" | "isViewOnly">;
  linkUrl: string;
}) {
  const now = useNow();
  const [isSending, setIsSending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const [view, setView] = useState<"closed" | "opening" | "failed" | "gone">("closed");
  const [opened, setOpened] = useState<Opened | null>(null);
  const close = useCallback(() => setOpened(null), []);
  const end = useCallback(() => {
    setOpened(null);
    setView("gone");
    // Tells the server too, so it destroys a view-only copy right away.
    void isStillLive(linkUrl);
  }, [linkUrl]);

  const msLeft = now ? file.expiresAt.getTime() - now.getTime() : null;
  const shareLeft = now ? getShareLeft(file.createdAt, file.expiresAt, now) : 1;

  if (view === "gone") {
    if (!file.isViewOnly) return <LinkGone />;
    return (
      <LinkGone title="This file destroyed itself.">
        Its time ran out or its owner turned it off. The copy behind this link can’t be opened
        again.
      </LinkGone>
    );
  }
  if (opened) {
    return (
      <FileViewer
        name={file.name}
        linkUrl={linkUrl}
        lifetimeMs={file.expiresAt.getTime() - file.createdAt.getTime()}
        isViewOnly={file.isViewOnly}
        opened={opened}
        onClose={close}
        onEnd={end}
      />
    );
  }

  // The server checks again on download. This keeps an open tab honest.
  if (msLeft !== null && msLeft <= 0) return <LinkGone />;

  /** The page comes loose for a moment, then settles again. */
  function showSending() {
    setIsSending(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsSending(false), 650);
  }

  async function open() {
    setView("opening");
    try {
      const ready = await openFile(linkUrl, file.name);
      if (ready) setOpened(ready);
      setView(ready ? "closed" : "gone");
    } catch (error) {
      console.error("The file was not opened:", error);
      setView("failed");
    }
  }

  return (
    <div className="shared starts-dark">
      <DarkHeader />
      <div className="wrap shared-main">
        <div className="shared-words">
          <h1 className="shared-name">{file.name}</h1>
          <p className="mt-4 text-lg text-ivory-soft">{formatBytes(file.sizeBytes)}</p>
          {file.isViewOnly ? (
            <>
              <button
                type="button"
                onClick={open}
                disabled={view === "opening"}
                className="btn btn-ivory mt-8"
              >
                {view === "opening" ? "Unlocking..." : "Open the file"}
              </button>
              <p role="status" className="mt-6 max-w-[42ch] text-[0.9375rem] text-ivory-soft">
                {view === "failed"
                  ? "It couldn’t be opened. Check your connection and try again."
                  : "You can look at it here, but not download it. It destroys itself when the time is up."}
              </p>
            </>
          ) : (
            <>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={`${linkUrl}/download`}
                  onClick={showSending}
                  className="btn btn-ivory"
                >
                  <DownloadIcon />
                  Download
                </a>
                {canView(file.name) && (
                  <button
                    type="button"
                    onClick={open}
                    disabled={view === "opening"}
                    className="btn btn-night"
                  >
                    {view === "opening" ? "Opening..." : "View it first"}
                  </button>
                )}
              </div>
              <p role="status" className="mt-6 text-[0.9375rem] text-ivory-soft">
                {view === "failed"
                  ? "It couldn’t be shown here. You can still download it."
                  : "Only download files from people you trust."}
              </p>
            </>
          )}
        </div>
        <FileField
          spent={1 - shareLeft}
          formed={isSending || view === "opening" ? 0.55 : 1}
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
