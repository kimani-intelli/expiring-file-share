import { unseal } from "../unseal";
import { readPages, type OpenFile } from "./pages";

export interface Opened {
  file: OpenFile;
  /** When the time runs out, on the clock that `performance.now()` uses. */
  endsAt: number;
  /** Drawn faintly over view-only files, so a screenshot can be traced. */
  mark: string | null;
}

/** Returns null if the link has ended. Throws if something went wrong. */
export async function openFile(linkUrl: string, name: string): Promise<Opened | null> {
  const lease = await fetch(`${linkUrl}/view`, { method: "POST", cache: "no-store" });
  if (lease.status === 404) return null;
  if (!lease.ok) throw new Error("The link could not be checked.");
  const { url, key, msLeft, mark } = await lease.json();
  const endsAt = performance.now() + msLeft;

  const answer = await fetch(url, { cache: "no-store", referrerPolicy: "no-referrer" });
  if (!answer.ok) throw new Error("The file could not be loaded.");
  const body = await answer.arrayBuffer();
  // Only view-only links have a key, because only their copies are encrypted.
  const bytes = key ? await unseal(body, key) : new Uint8Array(body);
  const file = await readPages(name, bytes);
  // Draws the first page small, so its fonts and images are ready when it shows.
  const [first] = file.pages;
  const rehearsal = document.createElement("canvas");
  rehearsal.width = 200;
  rehearsal.height = Math.round((200 * first.height) / first.width);
  await first.draw(rehearsal);
  return { file, endsAt, mark };
}

export async function isStillLive(linkUrl: string): Promise<boolean> {
  try {
    const answer = await fetch(`${linkUrl}/view`, { cache: "no-store" });
    return !answer.ok || (await answer.json()).isLive;
  } catch {
    // Being offline for a moment shouldn't destroy the file. The time still will.
    return true;
  }
}
