"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { TimeScale } from "@/components/time-scale";
import { atLeast } from "@/lib/at-least";
import type { ShareLink } from "@/lib/links";
import { routes } from "@/lib/routes";
import { formatTimeLeft, getShareLeft } from "@/lib/time-left";
import { useNow } from "@/lib/use-now";
import { turnOffLink } from "./actions";

export function LinkRow({ link, fileName }: { link: ShareLink; fileName: string }) {
  const now = useNow();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const msLeft = now ? link.expiresAt.getTime() - now.getTime() : null;
  const isExpired = msLeft !== null && msLeft <= 0;
  const shareLeft = now ? getShareLeft(link.createdAt, link.expiresAt, now) : 1;

  function turnOff() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await atLeast(850, turnOffLink(link.id));
        if (!result.ok) setError(result.error);
      } catch {
        setError("The link is still on. Try again.");
      }
    });
  }

  return (
    <li className="link-row" data-ending={isPending}>
      <div>
        <TimeScale shareLeft={isPending ? 0 : shareLeft} />
        <time
          dateTime={link.expiresAt.toISOString()}
          title={link.expiresAt.toLocaleString("en", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
          // The server doesn't know the reader's time zone, so the browser's text wins.
          suppressHydrationWarning
          className="mt-1.5 block min-h-6 text-[0.9375rem] font-medium tabular-nums"
        >
          {msLeft !== null && formatTimeLeft(msLeft)}
        </time>
      </div>

      {isExpired ? (
        <p className="text-ink-soft">This link has stopped working.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-5">
          <CopyButton token={link.token} fileName={fileName} onError={setError} />
          <a
            href={routes.shared(link.token)}
            aria-label={`Open the link for ${fileName}`}
            className="nav-link"
          >
            Open
          </a>
          <button
            type="button"
            disabled={isPending}
            onClick={turnOff}
            aria-label={`Turn off the link for ${fileName}`}
            className="nav-link text-rust disabled:opacity-60"
          >
            {isPending ? "Turning off..." : "Turn off"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="font-semibold text-rust">
          {error}
        </p>
      )}
    </li>
  );
}

function CopyButton({
  token,
  fileName,
  onError,
}: {
  token: string;
  fileName: string;
  onError: (message: string | null) => void;
}) {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    onError(null);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${routes.shared(token)}`);
    } catch {
      onError("Couldn’t copy it. Open the link and copy its address instead.");
      return;
    }
    setIsCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsCopied(false), 2200);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy the link for ${fileName}`}
      className="btn btn-line btn-small copy"
      data-copied={isCopied}
    >
      <span className="copy-icon">
        <CopyIcon />
        <CheckIcon />
      </span>
      <span className="min-w-[4.8em] text-left" aria-live="polite">
        {isCopied ? "Copied" : "Copy link"}
      </span>
    </button>
  );
}
