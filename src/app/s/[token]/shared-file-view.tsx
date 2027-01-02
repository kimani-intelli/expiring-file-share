"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DarkHeader } from "@/components/dark-header";
import { FileField } from "@/components/field/file-field";
import { DownloadIcon } from "@/components/icons";
import { TimeScale } from "@/components/time-scale";
import { canView, formatBytes } from "@/lib/file-rules";
import type { SharedFile } from "@/lib/links";
import { formatTimeLeft, getShareLeft } from "@/lib/time-left";
import { useNow } from "@/lib/use-now";
import { openFile, type Opened } from "@/lib/viewer/open-file";
import { FileViewer } from "./file-viewer";
import { LinkGone } from "./link-gone";

const MARKS = 120;
/** Matches the cover's animation in the styles. */
const LEAVE_MS = 520;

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
  // The cover stays until the file is ready, then fades while the file forms.
  const [cover, setCover] = useState<"there" | "leaving" | "gone">("there");
  const [coverTop, setCoverTop] = useState(0);
  const start = useCallback(() => {
    setCoverTop(-window.scrollY);
    setCover((now) => (now === "there" ? "leaving" : now));
  }, []);
  const close = useCallback(() => {
    setOpened(null);
    setCover("there");
    setView("closed");
  }, []);
  useLayoutEffect(() => {
    if (cover !== "leaving") return;
    window.scrollTo({ top: 0, behavior: "instant" });
    const leave = setTimeout(() => setCover("gone"), LEAVE_MS);
    return () => clearTimeout(leave);
  }, [cover]);
  const pictureRef = useRef<HTMLDivElement>(null);
  const [from, setFrom] = useState<DOMRect | null>(null);

  const msLeft = now ? file.expiresAt.getTime() - now.getTime() : null;
  const shareLeft = now ? getShareLeft(file.createdAt, file.expiresAt, now) : 1;

  if (view === "gone") return <LinkGone />;
  // The server checks again on download. This keeps an open tab honest.
  if (!opened && msLeft !== null && msLeft <= 0) return <LinkGone />;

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
      setFrom(pictureRef.current?.getBoundingClientRect() ?? null);
      if (ready) setOpened(ready);
      else setView("gone");
    } catch (error) {
      console.error("The file was not opened:", error);
      setView("failed");
    }
  }

  return (
    <>
      <DarkHeader />
      {cover !== "gone" && (
        <div
          className="shared starts-dark"
          data-leaving={cover === "leaving"}
          style={cover === "leaving" ? { top: coverTop } : undefined}
          inert={opened !== null}
        >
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
            <div ref={pictureRef}>
              <FileField
                spent={1 - shareLeft}
                formed={isSending || view === "opening" ? 0.55 : 1}
                className="shared-field"
              />
            </div>
          </div>
          <div className="wrap shared-time">
            <TimeScale shareLeft={shareLeft} marks={MARKS} />
            <p className="mt-4 min-h-6 font-medium tabular-nums">
              {msLeft !== null && formatTimeLeft(msLeft)}
            </p>
          </div>
        </div>
      )}
      {opened && (
        <FileViewer
          name={file.name}
          linkUrl={linkUrl}
          lifetimeMs={file.expiresAt.getTime() - file.createdAt.getTime()}
          isViewOnly={file.isViewOnly}
          opened={opened}
          from={from}
          isShown={cover !== "there"}
          onStart={start}
          onClose={close}
        />
      )}
    </>
  );
}
