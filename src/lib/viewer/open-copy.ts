import { unseal } from "../unseal";
import { readPages, type OpenFile } from "./pages";

export interface Opened {
  file: OpenFile;
  /** When the time runs out, on the clock that `performance.now()` uses. */
  endsAt: number;
  /** Drawn faintly over the file, so a screenshot can be traced to its link. */
  mark: string;
}

/** Returns null if the link has ended. Throws if something went wrong. */
export async function openCopy(linkUrl: string, name: string): Promise<Opened | null> {
  const lease = await fetch(`${linkUrl}/view`, { method: "POST", cache: "no-store" });
  if (lease.status === 404) return null;
  if (!lease.ok) throw new Error("The file could not be unlocked.");
  const { url, key, msLeft, mark } = await lease.json();
  const endsAt = performance.now() + msLeft;

  const copy = await fetch(url, { cache: "no-store", referrerPolicy: "no-referrer" });
  if (!copy.ok) throw new Error("The file could not be loaded.");
  const bytes = await unseal(await copy.arrayBuffer(), key);
  return { file: await readPages(name, bytes), endsAt, mark };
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
