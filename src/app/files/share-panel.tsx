"use client";

import { useId, useState, useTransition } from "react";
import { LifetimeChoice } from "@/components/lifetime-choice";
import type { ShareLink } from "@/lib/links";
import type { LinkLifetime } from "@/lib/share-links";
import { shareFile } from "./actions";
import { LinkRow } from "./link-row";

export function SharePanel({
  fileId,
  fileName,
  links,
}: {
  fileId: string;
  fileName: string;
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
        const result = await shareFile({ fileId, lifetime });
        if (result.ok) setIsOpen(false);
        else setError(result.error);
      } catch {
        setError("The link wasn’t made. Try again.");
      }
    });
  }

  return (
    <section aria-label={`Share ${fileName}`} className="file-row-share mt-5">
      {links.length > 0 && (
        <ul aria-label="Links that work now" className="mb-2 border-b border-line">
          {links.map((link) => (
            <LinkRow key={link.id} link={link} fileName={fileName} />
          ))}
        </ul>
      )}

      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(!isOpen)}
        className={links.length > 0 ? "text-link" : "btn btn-line btn-small"}
      >
        {links.length > 0 ? "Make another link" : "Share"}
      </button>

      <div id={panelId} className="unfold" data-open={isOpen} inert={!isOpen}>
        <div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-4 pb-1">
            <LifetimeChoice legend="The link lasts" value={lifetime} onChange={setLifetime} />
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
    </section>
  );
}
