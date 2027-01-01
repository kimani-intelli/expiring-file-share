import type { Queryable } from "./db";

export interface StoredFile {
  id: string;
  name: string;
  storagePath: string;
  sizeBytes: number;
  createdAt: Date;
}

export interface NewFile {
  id: string;
  userId: string;
  name: string;
  storagePath: string;
  sizeBytes: number;
  mimeType: string;
}

// Every query filters by user_id. Someone else's file looks the same as a file
// that does not exist.
const COLUMNS = `
  id,
  name,
  storage_path as "storagePath",
  size_bytes::int as "sizeBytes",
  created_at as "createdAt"
`;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export async function listFiles(db: Queryable, userId: string): Promise<StoredFile[]> {
  const { rows } = await db.query<StoredFile>(
    `select ${COLUMNS} from files where user_id = $1 order by created_at desc, id`,
    [userId],
  );
  return rows;
}

export async function getFile(
  db: Queryable,
  userId: string,
  id: string,
): Promise<StoredFile | null> {
  if (!isUuid(id)) return null;
  const { rows } = await db.query<StoredFile>(
    `select ${COLUMNS} from files where user_id = $1 and id = $2`,
    [userId, id],
  );
  return rows[0] ?? null;
}

/** Saving the same upload twice keeps the first copy. */
export async function saveFile(db: Queryable, file: NewFile): Promise<void> {
  await db.query(
    `insert into files (id, user_id, name, storage_path, size_bytes, mime_type)
     values ($1, $2, $3, $4, $5, $6)
     on conflict do nothing`,
    [file.id, file.userId, file.name, file.storagePath, file.sizeBytes, file.mimeType],
  );
}

/** Returns where the file was stored, or null if this user has no such file. */
export async function deleteFile(
  db: Queryable,
  userId: string,
  id: string,
): Promise<string | null> {
  if (!isUuid(id)) return null;
  const { rows } = await db.query<{ storagePath: string }>(
    `delete from files where user_id = $1 and id = $2
     returning storage_path as "storagePath"`,
    [userId, id],
  );
  return rows[0]?.storagePath ?? null;
}

/** Removes everything saved for a user. Their share links go with the files. */
export async function deleteAllFiles(tx: Queryable, userId: string): Promise<void> {
  await tx.query("delete from files where user_id = $1", [userId]);
  await tx.query("delete from uploads where user_id = $1", [userId]);
}
