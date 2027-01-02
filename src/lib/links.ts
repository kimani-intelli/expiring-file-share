import type { Queryable } from "./db";
import { isUuid } from "./files";

export interface ShareLink {
  id: string;
  fileId: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface SharedFile {
  name: string;
  storagePath: string;
  sizeBytes: number;
  createdAt: Date;
  expiresAt: Date;
  revoked: boolean;
}

/** Returns false if this user has no such file. */
export async function createLink(
  db: Queryable,
  userId: string,
  link: { fileId: string; token: string; expiresAt: Date },
): Promise<boolean> {
  if (!isUuid(link.fileId)) return false;
  // Selecting from files means a link can only be made by the file's owner.
  const { rows } = await db.query<{ id: string }>(
    `insert into share_links (file_id, token, expires_at)
     select id, $3, $4 from files where user_id = $1 and id = $2
     returning id`,
    [userId, link.fileId, link.token, link.expiresAt],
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
            l.created_at as "createdAt", l.expires_at as "expiresAt"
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
  const { rows } = await db.query<SharedFile>(
    `select f.name, f.storage_path as "storagePath", f.size_bytes::int as "sizeBytes",
            l.created_at as "createdAt", l.expires_at as "expiresAt", l.revoked
     from share_links l
     join files f on f.id = l.file_id
     where l.token = $1`,
    [token],
  );
  return rows[0] ?? null;
}
