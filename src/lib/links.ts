import type { Queryable } from "./db";
import { isUuid } from "./files";

export interface ShareLink {
  id: string;
  fileId: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
  isViewOnly: boolean;
}

/** The encrypted copy behind a view-only link, and the key that opens it. */
export interface SealedCopy {
  path: string;
  key: string;
}

export interface SharedFile {
  linkId: string;
  name: string;
  storagePath: string;
  sizeBytes: number;
  createdAt: Date;
  expiresAt: Date;
  revoked: boolean;
  isViewOnly: boolean;
  /** Null for ordinary links, and once a copy has been destroyed. */
  copy: SealedCopy | null;
}

/** Returns false if this user has no such file. */
export async function createLink(
  db: Queryable,
  userId: string,
  link: { fileId: string; token: string; expiresAt: Date; copy?: SealedCopy },
): Promise<boolean> {
  if (!isUuid(link.fileId)) return false;
  // Selecting from files means a link can only be made by the file's owner.
  const { rows } = await db.query<{ id: string }>(
    `insert into share_links (file_id, token, expires_at, is_view_only, copy_path, copy_key)
     select id, $3, $4, $5, $6, $7 from files where user_id = $1 and id = $2
     returning id`,
    [
      userId,
      link.fileId,
      link.token,
      link.expiresAt,
      link.copy !== undefined,
      link.copy?.path ?? null,
      link.copy?.key ?? null,
    ],
  );
  return rows.length > 0;
}

/** Links that still work, for every file this user owns. */
export async function listActiveLinks(
  db: Queryable,
  userId: string,
): Promise<ShareLink[]> {
  const { rows } = await db.query<ShareLink>(
    `select l.id, l.file_id as "fileId", l.token,
            l.created_at as "createdAt", l.expires_at as "expiresAt",
            l.is_view_only as "isViewOnly"
     from share_links l
     join files f on f.id = l.file_id
     where f.user_id = $1 and not l.revoked and l.expires_at > now()
     order by l.expires_at, l.id`,
    [userId],
  );
  return rows;
}

/** Returns false if this user has no such link. */
export async function revokeLink(
  db: Queryable,
  userId: string,
  linkId: string,
): Promise<boolean> {
  if (!isUuid(linkId)) return false;
  const { rows } = await db.query<{ id: string }>(
    `update share_links l set revoked = true
     from files f
     where f.id = l.file_id and f.user_id = $1 and l.id = $2
     returning l.id`,
    [userId, linkId],
  );
  return rows.length > 0;
}

/** Finds a link by token, even if it has expired. Callers must check its status. */
export async function findSharedFile(
  db: Queryable,
  token: string,
): Promise<SharedFile | null> {
  const { rows } = await db.query<
    Omit<SharedFile, "copy"> & { copyPath: string | null; copyKey: string | null }
  >(
    `select l.id as "linkId", f.name, f.storage_path as "storagePath", f.size_bytes::int as "sizeBytes",
            l.created_at as "createdAt", l.expires_at as "expiresAt", l.revoked,
            l.is_view_only as "isViewOnly", l.copy_path as "copyPath", l.copy_key as "copyKey"
     from share_links l
     join files f on f.id = l.file_id
     where l.token = $1`,
    [token],
  );
  if (rows.length === 0) return null;
  const { copyPath, copyKey, ...file } = rows[0];
  return { ...file, copy: copyPath && copyKey ? { path: copyPath, key: copyKey } : null };
}

/** Where the encrypted copies of one file are stored. */
export async function listCopyPaths(
  db: Queryable,
  userId: string,
  fileId: string,
): Promise<string[]> {
  if (!isUuid(fileId)) return [];
  const { rows } = await db.query<{ path: string }>(
    `select l.copy_path as path
     from share_links l
     join files f on f.id = l.file_id
     where f.user_id = $1 and f.id = $2 and l.copy_path is not null`,
    [userId, fileId],
  );
  return rows.map(({ path }) => path);
}

const COPIES_AT_ONCE = 50;

/**
 * Throws away the keys of view-only links that have ended, which makes their
 * copies unreadable at once. Returns the copies that still have to be deleted.
 */
export async function destroyEndedKeys(
  db: Queryable,
): Promise<{ linkId: string; path: string }[]> {
  const { rows } = await db.query<{ linkId: string; path: string }>(
    `update share_links set copy_key = null
     where id in (
       select id from share_links
       where copy_path is not null and (revoked or expires_at <= now())
       order by expires_at
       limit $1
     )
     returning id as "linkId", copy_path as path`,
    [COPIES_AT_ONCE],
  );
  return rows;
}

/** Call once the copy is gone from the bucket, so it isn't deleted again. */
export async function forgetCopy(db: Queryable, linkId: string): Promise<void> {
  await db.query(
    "update share_links set copy_path = null, copy_key = null where id = $1",
    [linkId],
  );
}
