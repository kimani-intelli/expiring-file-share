"use client";

import { useId, useState, useTransition } from "react";
import type { ShareLink } from "@/lib/links";
import { routes } from "@/lib/routes";
import { shareFile, turnOffLink } from "./actions";

const LIFETIMES = [
  { value: "1h", label: "1 hour" },
  { value: "24h", label: "24 hours" },
  { value: "7d", label: "7 days" },
];

export function SharePanel({
  fileId,
  fileName,
  links,
}: {
  fileId: string;
  fileName: string;
  links: ShareLink[];
}) {
  const selectId = useId();
  const [lifetime, setLifetime] = useState("24h");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>, done: string) {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await action();
        setMessage(result.ok ? done : result.error);
      } catch {
        setMessage("Something went wrong. Try again.");
      }
    });
  }

  async function copy(token: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${routes.shared(token)}`);
      setMessage("Link copied.");
    } catch {
      setMessage("Couldn't copy. Open the link and copy its address instead.");
    }
  }

  return (
    <section aria-label={`Share ${fileName}`} className="w-full text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={selectId}>Link lasts</label>
        <select
          id={selectId}
          value={lifetime}
          onChange={(event) => setLifetime(event.target.value)}
          className="rounded-md border border-neutral-300 px-2 py-1"
        >
          {LIFETIMES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={isPending}
          onClick={() => run(() => shareFile({ fileId, lifetime }), "Link created.")}
          className="rounded-md border border-neutral-900 px-3 py-1 disabled:opacity-60"
        >
          Create link
        </button>
        <span role="status">{message}</span>
      </div>

      {links.length > 0 && (
        <ul className="mt-3 space-y-2">
          {links.map((link) => (
            <li key={link.id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <ExpiryTime date={link.expiresAt} />
              <button type="button" onClick={() => copy(link.token)} className="underline">
                Copy link
              </button>
              <a href={routes.shared(link.token)} className="underline">
                Open
              </a>
              <button
                type="button"
                disabled={isPending}
                onClick={() => run(() => turnOffLink(link.id), "Link turned off.")}
                className="text-red-700 underline disabled:opacity-60"
              >
                Turn off
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ExpiryTime({ date }: { date: Date }) {
  // The server doesn't know the reader's time zone, so the browser's text wins.
  return (
    <time dateTime={date.toISOString()} suppressHydrationWarning>
      Expires {date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
    </time>
  );
}
