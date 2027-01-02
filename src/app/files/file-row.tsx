"use client";

import { useEffect, useId, useRef, useState, useTransition, type CSSProperties } from "react";
import { FileType } from "@/components/file-type";
import { DownloadIcon } from "@/components/icons";
import { formatBytes } from "@/lib/file-rules";
import type { StoredFile } from "@/lib/files";
import type { ShareLink } from "@/lib/links";
import type { LinkLifetime } from "@/lib/share-links";
import { LIFETIMES } from "@/lib/time-left";
import { shareFile } from "./actions";
import { DeleteButton } from "./delete-button";
import { LinkRow } from "./link-row";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

/**
 * A file, and its link if it has one. Sharing is only offered when there is no
 * live link, so a countdown never sits next to an offer to start another.
 */
export function FileRow({
  file,
  links,
  order,
  onTurnOff,
}: {
  file: Pick<StoredFile, "id" | "name" | "sizeBytes" | "createdAt">;
  links: ShareLink[];
  order: number;
  onTurnOff: () => void;
}) {
  const panelId = useId();
  const firstChoiceRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [making, setMaking] = useState<LinkLifetime | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isShared = links.length > 0;
  const isChoosing = isOpen && !isShared;

  useEffect(() => {
    if (isChoosing) firstChoiceRef.current?.focus({ preventScroll: true });
  }, [isChoosing]);

  function create(lifetime: LinkLifetime) {
    setError(null);
    setMaking(lifetime);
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
    <li className="file-row" style={{ "--order": order } as CSSProperties}>
      <FileType name={file.name} />
      <div className="file-row-head" data-shared={isShared}>
        <div className="min-w-0 sm:flex-1">
          <h2 className="text-lg leading-snug font-semibold tracking-[-0.015em] break-words">
            {file.name}
          </h2>
          <p className="text-ivory-soft">
            {formatBytes(file.sizeBytes)}, added {dateFormat.format(file.createdAt)}
          </p>
        </div>
        <div className="file-row-tools flex items-center gap-1">
          {!isShared && (
            <button
              type="button"
              aria-expanded={isChoosing}
              aria-controls={panelId}
              aria-label={`Share ${file.name}`}
              onClick={() => setIsOpen(!isOpen)}
              className="btn btn-ivory btn-small mr-2"
            >
              Share
            </button>
          )}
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
        <div id={panelId} className="unfold" data-open={isChoosing} inert={!isChoosing}>
          <div>
            <div role="group" aria-label={`Make a link to ${file.name}`} className="make-link">
              <p>Make a link that lasts</p>
              <div className="make-link-choices">
                {LIFETIMES.map(({ value, label }, index) => (
                  <button
                    key={value}
                    ref={index === 0 ? firstChoiceRef : undefined}
                    type="button"
                    disabled={isPending}
                    onClick={() => create(value)}
                    className="btn btn-night btn-small"
                  >
                    {isPending && making === value ? "Making it..." : label}
                  </button>
                ))}
              </div>
            </div>
            {error && (
              <p role="alert" className="pt-2 font-semibold text-accent">
                {error}
              </p>
            )}
          </div>
        </div>
        {isShared && (
          <ul aria-label={`The live link to ${file.name}`}>
            {links.map((link) => (
              <LinkRow key={link.id} link={link} fileName={file.name} onTurnOff={onTurnOff} />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
