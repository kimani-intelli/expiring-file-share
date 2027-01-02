"use client";

import { useId, useState, useTransition } from "react";
import { FileType } from "@/components/file-type";
import { DownloadIcon } from "@/components/icons";
import { LifetimeChoice } from "@/components/lifetime-choice";
import { formatBytes } from "@/lib/file-rules";
import type { StoredFile } from "@/lib/files";
import type { ShareLink } from "@/lib/links";
import type { LinkLifetime } from "@/lib/share-links";
import { shareFile } from "./actions";
import { DeleteButton } from "./delete-button";
import { LinkRow } from "./link-row";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export function FileRow({
  file,
  links,
}: {
  file: Pick<StoredFile, "id" | "name" | "sizeBytes" | "createdAt">;
  links: ShareLink[];
}) {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [lifetime, setLifetime] = useState<LinkLifetime>("24h");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function create() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await shareFile({ fileId: file.id, lifetime });
        if (result.ok) setIsOpen(false);
        else setError(result.error);
      } catch {
        setError("The link wasn’t made. Try again.");
      }
    });
  }

  return (
    <li className="file-row">
      <FileType name={file.name} />
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 sm:flex-1">
          <h2 className="text-lg leading-snug font-semibold tracking-[-0.015em] break-words">
            {file.name}
          </h2>
          <p className="text-ink-soft">
            {formatBytes(file.sizeBytes)}, added {dateFormat.format(file.createdAt)}
          </p>
        </div>
        <div className="file-row-tools flex items-center gap-1">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={panelId}
            aria-label={`Share ${file.name}`}
            onClick={() => setIsOpen(!isOpen)}
            className="btn btn-line btn-small mr-2"
          >
            Share
          </button>
          <a
            href={`/files/${file.id}/download`}
            aria-label={`Download ${file.name}`}
            className="icon-btn"
          >
            <DownloadIcon />
          </a>
          <DeleteButton fileId={file.id} fileName={file.name} />
        </div>
      </div>

      <div className="file-row-share">
        <div id={panelId} className="unfold" data-open={isOpen} inert={!isOpen}>
          <div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-5 pb-1">
              <LifetimeChoice legend="Link lasts" value={lifetime} onChange={setLifetime} />
              <button
                type="button"
                disabled={isPending}
                onClick={create}
                className="btn btn-ink btn-small"
              >
                {isPending ? "Creating..." : "Create link"}
              </button>
            </div>
            {error && (
              <p role="alert" className="pt-2 font-semibold text-rust">
                {error}
              </p>
            )}
          </div>
        </div>
        {links.length > 0 && (
          <ul aria-label={`Links to ${file.name} that work now`} className="mt-5 -mb-3">
            {links.map((link) => (
              <LinkRow key={link.id} link={link} fileName={file.name} />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
