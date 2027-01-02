"use client";

import { useId, useState, useTransition, type CSSProperties } from "react";
import { DownloadIcon } from "@/components/icons";
import { WearingFile } from "@/components/wearing-file";
import { formatBytes } from "@/lib/file-rules";
import type { StoredFile } from "@/lib/files";
import type { ShareLink } from "@/lib/links";
import { getShareLeft } from "@/lib/time-left";
import { useNow } from "@/lib/use-now";
import { shareFile } from "./actions";
import { DeleteButton } from "./delete-button";
import { LinkRow } from "./link-row";
import { MakeLink } from "./make-link";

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
  const [isOpen, setIsOpen] = useState(false);
  const [making, setMaking] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isShared = links.length > 0;
  const isChoosing = isOpen && !isShared;

  const now = useNow();
  // Older files can have more than one link. The icon follows the last to go.
  const shareLeft =
    now && isShared
      ? Math.max(...links.map((link) => getShareLeft(link.createdAt, link.expiresAt, now)))
      : null;

  function create(minutes: number, isViewOnly: boolean) {
    setError(null);
    setMaking(minutes);
    startTransition(async () => {
      try {
        const result = await shareFile({ fileId: file.id, minutes, isViewOnly });
        if (result.ok) setIsOpen(false);
        else setError(result.error);
      } catch {
        setError("The link wasn’t made. Try again.");
      }
    });
  }

  return (
    <li className="file-row" style={{ "--order": order } as CSSProperties}>
      <WearingFile name={file.name} shareLeft={shareLeft} />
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
            <MakeLink
              fileName={file.name}
              isOpen={isChoosing}
              making={isPending ? making : null}
              onMake={create}
            />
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
