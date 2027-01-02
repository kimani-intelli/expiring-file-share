import { db } from "./db";
import { findSharedFile, type SharedFile } from "./links";
import { getLinkStatus, isLinkToken } from "./share-links";

/**
 * The only way visitor pages should read a shared file. Unknown, expired and
 * turned-off links all return null, so a visitor can't tell them apart.
 */
export async function openSharedFile(token: string): Promise<SharedFile | null> {
  if (!isLinkToken(token)) return null;
  const file = await findSharedFile(db, token);
  if (!file || getLinkStatus(file, new Date()) !== "active") return null;
  // A view-only link without its copy has nothing left to show.
  if (file.isViewOnly && !file.copy) return null;
  return file;
}
