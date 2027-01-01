import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MAX_FILE_BYTES, MAX_USER_BYTES } from "./file-rules";
import { saveFile } from "./files";
import {
  claimUpload,
  getStorageUsed,
  listAbandonedUploads,
  reserveUpload,
} from "./uploads";

const db = new PGlite();
const schema = readFileSync("db/schema.sql", "utf8");

const user = "user_owner";
const id = (n: number) => `11111111-1111-4111-8111-${String(n).padStart(12, "0")}`;

const reserve = (n: number, sizeBytes: number, userId = user) =>
  db.transaction((tx) => reserveUpload(tx, userId, id(n), sizeBytes));

async function fillStorage() {
  for (let n = 0; n < MAX_USER_BYTES / MAX_FILE_BYTES; n++) {
    await reserve(n, MAX_FILE_BYTES);
  }
}

beforeAll(async () => {
  await db.exec(schema);
});

beforeEach(async () => {
  await db.exec("truncate files, uploads cascade");
});

afterAll(() => db.close());

it("can run the schema again without losing data", async () => {
  await reserve(1, 100);
  await db.exec(schema);
  expect(await getStorageUsed(db, user)).toBe(100);
});

it("counts saved files and uploads in progress", async () => {
  await reserve(1, 100);
  await saveFile(db, {
    id: id(2),
    userId: user,
    name: "report.pdf",
    storagePath: `${user}/${id(2)}`,
    sizeBytes: 50,
    mimeType: "application/pdf",
  });
  expect(await getStorageUsed(db, user)).toBe(150);
  expect(await getStorageUsed(db, "user_other")).toBe(0);
});

describe("the storage limit", () => {
  it("allows uploads up to the limit and refuses the next byte", async () => {
    await fillStorage();
    expect(await getStorageUsed(db, user)).toBe(MAX_USER_BYTES);
    expect(await reserve(99, 1)).toBe(false);
  });

  it("applies to each user separately", async () => {
    await fillStorage();
    expect(await reserve(99, 1, "user_other")).toBe(true);
  });

  it("frees the space when a reservation ends", async () => {
    await fillStorage();
    expect(await claimUpload(db, user, id(0))).toBe(true);
    expect(await reserve(99, MAX_FILE_BYTES)).toBe(true);
  });
});

it("lets only the owner claim an upload, and only once", async () => {
  await reserve(1, 100);
  expect(await claimUpload(db, "user_other", id(1))).toBe(false);
  expect(await claimUpload(db, user, id(1))).toBe(true);
  expect(await claimUpload(db, user, id(1))).toBe(false);
});

it("lists only uploads that are over an hour old", async () => {
  await reserve(1, 100);
  await reserve(2, 100);
  await db.query(
    "update uploads set created_at = now() - interval '61 minutes' where id = $1",
    [id(1)],
  );
  expect(await listAbandonedUploads(db, user)).toEqual([id(1)]);
});
