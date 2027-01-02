"use client";

import { useRef, useState, useTransition } from "react";
import { TrashIcon } from "@/components/icons";
import { atLeast } from "@/lib/at-least";
import { removeFile } from "./actions";

/** Asks in place before deleting, because a deleted file can't come back. */
export function DeleteButton({ fileId, fileName }: { fileId: string; fileName: string }) {
  const openRef = useRef<HTMLButtonElement>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function keep() {
    setIsAsking(false);
    setError(null);
    requestAnimationFrame(() => openRef.current?.focus());
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await atLeast(500, removeFile(fileId));
        if (!result.ok) setError(result.error);
      } catch {
        setError("It wasn’t deleted. Try again.");
      }
    });
  }

  if (!isAsking) {
    return (
      <button
        ref={openRef}
        type="button"
        onClick={() => setIsAsking(true)}
        aria-label={`Delete ${fileName}`}
        className="icon-btn"
      >
        <TrashIcon />
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={`Delete ${fileName}?`}
      data-ending={isPending}
      onKeyDown={(event) => event.key === "Escape" && !isPending && keep()}
      className="fade-in flex flex-wrap items-center gap-x-4 gap-y-2"
    >
      <p className="font-semibold">Delete this file and its links?</p>
      <button
        type="button"
        onClick={remove}
        disabled={isPending}
        className="btn btn-rust btn-small"
      >
        {isPending ? "Deleting..." : "Delete"}
      </button>
      <button
        type="button"
        autoFocus
        onClick={keep}
        disabled={isPending}
        className="text-link disabled:opacity-60"
      >
        Keep it
      </button>
      {error && (
        <p role="alert" className="w-full font-semibold text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
