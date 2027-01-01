// Creates any missing tables in the database that DATABASE_URL points to.
import { readFile } from "node:fs/promises";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set DATABASE_URL in .env.local first.");

const { hostname } = new URL(connectionString);
const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
const client = new pg.Client({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

await client.connect();
try {
  const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
  // Sent as one query, so Postgres undoes everything if any part fails.
  await client.query(schema);
  console.log("The database tables are ready.");
} finally {
  await client.end();
}
