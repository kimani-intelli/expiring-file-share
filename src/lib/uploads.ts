import type { Queryable } from "./db";
import { MAX_USER_BYTES } from "./file-rules";

/** Space taken by saved files and by uploads still in progress. */
export async function getStorageUsed(db: Queryable, userId: string): Promise<number> {
  const { rows } = await db.query<{ used: number }>(
    `select (
       (select coalesce(sum(size_bytes), 0) from files where user_id = $1) +
       (select coalesce(sum(size_bytes), 0) from uploads where user_id = $1)
     )::float8 as used`,
    [userId],
  );
  return rows[0].used;
}

/**
 * Sets space aside before an upload starts. Returns false if it would pass the
 * user's limit. Must run in a transaction, because the lock lasts until it ends.
 */
export async function reserveUpload(
  tx: Queryable,
  userId: string,
  fileId: string,
  sizeBytes: number,
): Promise<boolean> {
  // One reservation at a time per user, so two can't both take the last space.
  await tx.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [userId]);

  if ((await getStorageUsed(tx, userId)) + sizeBytes > MAX_USER_BYTES) return false;

  await tx.query("insert into uploads (id, user_id, size_bytes) values ($1, $2, $3)", [
    fileId,
    userId,
    sizeBytes,
  ]);
  return true;
}

/** Ends a reservation. Returns false if this user has no such reservation. */
export async function claimUpload(
  tx: Queryable,
  userId: string,
  fileId: string,
): Promise<boolean> {
  const { rows } = await tx.query<{ id: string }>(
    "delete from uploads where user_id = $1 and id = $2 returning id",
    [userId, fileId],
  );
  return rows.length > 0;
}

/** An hour is well past the 10 minutes in which an upload has to start. */
export async function listAbandonedUploads(
  db: Queryable,
  userId: string,
): Promise<string[]> {
  const { rows } = await db.query<{ id: string }>(
    `select id from uploads
     where user_id = $1 and created_at < now() - interval '1 hour'`,
    [userId],
  );
  return rows.map((row) => row.id);
}
