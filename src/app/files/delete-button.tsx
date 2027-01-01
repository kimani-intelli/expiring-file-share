"use client";

import { useState, useTransition } from "react";
import { removeFile } from "./actions";

export function DeleteButton({ fileId, fileName }: { fileId: string; fileName: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    if (!window.confirm(`Delete ${fileName}? This can't be undone.`)) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await removeFile(fileId);
        if (!result.ok) setError(result.error);
      } catch {
        setError("Delete failed. Try again.");
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        aria-label={`Delete ${fileName}`}
        className="text-red-700 underline disabled:opacity-60"
      >
        {isPending ? "Deleting..." : "Delete"}
      </button>
      {error && (
        <span role="alert" className="text-sm text-red-700">
          {error}
        </span>
      )}
    </>
  );
}
