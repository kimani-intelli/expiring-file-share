import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  deleteAllFiles,
  deleteFile,
  getFile,
  listFiles,
  saveFile,
  type NewFile,
} from "./files";
import { createLink, findSharedFile } from "./links";
import { getStorageUsed, reserveUpload } from "./uploads";

// PGlite is Postgres running in memory, so these tests use the real schema.
const db = new PGlite();

const file: NewFile = {
  id: "11111111-1111-4111-8111-111111111111",
  userId: "user_owner",
  name: "report.pdf",
  storagePath: "user_owner/11111111-1111-4111-8111-111111111111",
  sizeBytes: 2048,
  mimeType: "application/pdf",
};

beforeAll(async () => {
  await db.exec(readFileSync("db/schema.sql", "utf8"));
});

beforeEach(async () => {
  await db.exec("truncate files cascade");
  await saveFile(db, file);
});

afterAll(() => db.close());

describe("the owner", () => {
  it("sees the saved file", async () => {
    const [saved] = await listFiles(db, file.userId);
    expect(saved).toMatchObject({ id: file.id, name: "report.pdf", sizeBytes: 2048 });
    expect(await getFile(db, file.userId, file.id)).toEqual(saved);
  });

  it("can save the same upload twice without a duplicate", async () => {
    await saveFile(db, file);
    expect(await listFiles(db, file.userId)).toHaveLength(1);
  });

  it("can delete the file", async () => {
    expect(await deleteFile(db, file.userId, file.id)).toBe(file.storagePath);
    expect(await listFiles(db, file.userId)).toEqual([]);
  });
});

describe("another user", () => {
  it("can't list, open or delete the file", async () => {
    expect(await listFiles(db, "user_other")).toEqual([]);
    expect(await getFile(db, "user_other", file.id)).toBeNull();
    expect(await deleteFile(db, "user_other", file.id)).toBeNull();
    expect(await listFiles(db, file.userId)).toHaveLength(1);
  });
});

it("treats a malformed ID as a missing file", async () => {
  expect(await getFile(db, file.userId, "not-an-id")).toBeNull();
  expect(await deleteFile(db, file.userId, "not-an-id")).toBeNull();
});

it("deletes one user's files, links and uploads, and nobody else's", async () => {
  const id = (n: number) => `22222222-2222-4222-8222-22222222222${n}`;
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  const other = { ...file, id: id(1), userId: "user_other", storagePath: "user_other/1" };

  await createLink(db, file.userId, { fileId: file.id, token: "a-token", expiresAt });
  await db.transaction((tx) => reserveUpload(tx, file.userId, id(2), 100));
  await saveFile(db, other);

  await db.transaction((tx) => deleteAllFiles(tx, file.userId));

  expect(await getStorageUsed(db, file.userId)).toBe(0);
  expect(await findSharedFile(db, "a-token")).toBeNull();
  expect(await listFiles(db, other.userId)).toHaveLength(1);
});
