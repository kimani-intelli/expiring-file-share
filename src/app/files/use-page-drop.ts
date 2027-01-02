"use client";

import { useEffect, useEffectEvent, useState } from "react";

/** Lets a file be dropped anywhere on the page. Returns whether one is over it. */
export function usePageDrop(onDrop: (file: File | undefined) => void): boolean {
  const [isOver, setIsOver] = useState(false);
  const drop = useEffectEvent(onDrop);

  useEffect(() => {
    // Every element the pointer crosses sends its own enter and leave.
    let depth = 0;
    const hasFile = (event: DragEvent) => event.dataTransfer?.types.includes("Files");

    function handleEnter(event: DragEvent) {
      if (!hasFile(event)) return;
      depth += 1;
      setIsOver(true);
    }
    function handleLeave(event: DragEvent) {
      if (!hasFile(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setIsOver(false);
    }
    function handleOver(event: DragEvent) {
      if (hasFile(event)) event.preventDefault();
    }
    function handleDrop(event: DragEvent) {
      if (!hasFile(event)) return;
      event.preventDefault();
      depth = 0;
      setIsOver(false);
      drop(event.dataTransfer?.files[0]);
    }

    window.addEventListener("dragenter", handleEnter);
    window.addEventListener("dragleave", handleLeave);
    window.addEventListener("dragover", handleOver);
    window.addEventListener("drop", handleDrop);
    return () => {
      window.removeEventListener("dragenter", handleEnter);
      window.removeEventListener("dragleave", handleLeave);
      window.removeEventListener("dragover", handleOver);
      window.removeEventListener("drop", handleDrop);
    };
  }, []);

  return isOver;
}
