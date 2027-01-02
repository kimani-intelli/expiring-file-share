"use client";

import { FileSheet, getFileKind } from "@/components/file-sheet";
import { DownloadIcon } from "@/components/icons";
import { Ticket } from "@/components/ticket";
import { formatBytes } from "@/lib/file-rules";
import type { SharedFile } from "@/lib/links";
import { formatTimeLeft, getStubsLeft, getTicket } from "@/lib/ticket";
import { useNow } from "@/lib/use-now";
import { LinkGone } from "./link-gone";

export function SharedTicket({
  file,
  downloadUrl,
}: {
  file: Pick<SharedFile, "name" | "sizeBytes" | "createdAt" | "expiresAt">;
  downloadUrl: string;
}) {
  const now = useNow();
  const ticket = getTicket(file.createdAt, file.expiresAt);
  const msLeft = now ? file.expiresAt.getTime() - now.getTime() : null;

  // The server checks again on download. This keeps an open tab honest.
  if (msLeft !== null && msLeft <= 0) return <LinkGone />;

  return (
    <>
      <Ticket
        stubs={ticket.stubs}
        left={now ? getStubsLeft(ticket, file.expiresAt, now) : ticket.stubs}
        className="shared-ticket"
        bodyClassName="flex-1 p-7 sm:p-10"
      >
        <FileSheet kind={getFileKind(file.name)} className="w-20" />
        <h1 className="mt-5 text-2xl leading-tight font-extrabold tracking-[-0.03em] break-words sm:text-3xl">
          {file.name}
        </h1>
        <p className="mt-2 font-semibold tabular-nums">
          {formatBytes(file.sizeBytes)}
          <span className="block min-h-6">{msLeft !== null && formatTimeLeft(msLeft)}</span>
        </p>
        <a href={downloadUrl} className="btn btn-ink mt-6">
          <DownloadIcon />
          Download
        </a>
      </Ticket>
      <p className="mt-8 text-center text-ink-soft">
        Only download files from people you trust.
      </p>
    </>
  );
}
