import { Pool } from "pg";
import { requireEnv } from "./env";

/** The part of a database client that queries need. Tests pass their own. */
export interface Queryable {
  query<Row>(text: string, params?: unknown[]): Promise<{ rows: Row[] }>;
}

// Kept on globalThis so hot reloads in development reuse one pool.
const globalForDb = globalThis as typeof globalThis & { pool?: Pool };

function getPool(): Pool {
  globalForDb.pool ??= createPool();
  return globalForDb.pool;
}

function createPool(): Pool {
  const connectionString = requireEnv("DATABASE_URL");
  const { hostname } = new URL(connectionString);
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";

  return new Pool({
    connectionString,
    max: 5,
    // Railway uses a self-signed certificate. Traffic is encrypted, but the
    // certificate can't be checked against a public authority.
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
}

export const db: Queryable = {
  query: async <Row>(text: string, params?: unknown[]) => {
    const { rows } = await getPool().query(text, params);
    return { rows: rows as Row[] };
  },
};

/** Runs the work in one transaction and undoes it if anything throws. */
export async function withTransaction<T>(
  work: (tx: Queryable) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  let failure: Error | undefined;
  try {
    await client.query("begin");
    const result = await work({
      query: async <Row>(text: string, params?: unknown[]) => {
        const { rows } = await client.query(text, params);
        return { rows: rows as Row[] };
      },
    });
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch((rollbackError: Error) => {
      failure = rollbackError;
    });
    throw error;
  } finally {
    // Passing an error drops a broken connection instead of reusing it.
    client.release(failure);
  }
}
