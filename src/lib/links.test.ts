import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { deleteFile, saveFile } from "./files";
import {
  createLink,
  destroyEndedKeys,
  findSharedFile,
  forgetCopy,
  listActiveLinks,
  listCopyPaths,
  revokeLink,
} from "./links";

const db = new PGlite();
const owner = "user_owner";
const fileId = "11111111-1111-4111-8111-111111111111";
const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000);

beforeAll(async () => {
  await db.exec(readFileSync("db/schema.sql", "utf8"));
});

beforeEach(async () => {
  await db.exec("truncate files cascade");
  await saveFile(db, {
    id: fileId,
    userId: owner,
    name: "report.pdf",
    storagePath: `${owner}/${fileId}`,
    sizeBytes: 2048,
    mimeType: "application/pdf",
  });
  await createLink(db, owner, { fileId, token: "active", expiresAt: hoursFromNow(24) });
});

afterAll(() => db.close());

describe("the owner", () => {
  it("sees links that still work, but not expired ones", async () => {
    await createLink(db, owner, { fileId, token: "expired", expiresAt: hoursFromNow(-1) });

    const links = await listActiveLinks(db, owner);
    expect(links.map((link) => link.token)).toEqual(["active"]);
  });

  it("can turn a link off", async () => {
    const [link] = await listActiveLinks(db, owner);

    expect(await revokeLink(db, owner, link.id)).toBe(true);
    expect(await listActiveLinks(db, owner)).toEqual([]);
    expect(await findSharedFile(db, "active")).toMatchObject({ revoked: true });
  });

  it("can't create a link that lasts more than 7 days", async () => {
    await expect(
      createLink(db, owner, { fileId, token: "long", expiresAt: hoursFromNow(24 * 8) }),
    ).rejects.toThrow("share_links_max_lifetime");
  });
});

describe("another user", () => {
  it("can't create, see or turn off links for the file", async () => {
    const [link] = await listActiveLinks(db, owner);
    const attempt = { fileId, token: "stolen", expiresAt: hoursFromNow(1) };

    expect(await createLink(db, "user_other", attempt)).toBe(false);
    expect(await listActiveLinks(db, "user_other")).toEqual([]);
    expect(await revokeLink(db, "user_other", link.id)).toBe(false);
    expect(await findSharedFile(db, "active")).toMatchObject({ revoked: false });
  });
});

describe("findSharedFile", () => {
  it("returns only the linked file", async () => {
    expect(await findSharedFile(db, "active")).toMatchObject({
      name: "report.pdf",
      sizeBytes: 2048,
    });
    expect(await findSharedFile(db, "unknown")).toBeNull();
  });

  it("stops working once the file is deleted", async () => {
    await deleteFile(db, owner, fileId);
    expect(await findSharedFile(db, "active")).toBeNull();
  });
});

describe("view-only links", () => {
  const copy = { path: `${owner}/copy`, key: "secret" };
  const makeSealed = (hours: number) =>
    createLink(db, owner, { fileId, token: "sealed", expiresAt: hoursFromNow(hours), copy });

  it("keep the key while the link is live", async () => {
    await makeSealed(1);

    expect(await destroyEndedKeys(db)).toEqual([]);
    expect(await findSharedFile(db, "sealed")).toMatchObject({ isViewOnly: true, copy });
    expect(await findSharedFile(db, "active")).toMatchObject({ isViewOnly: false, copy: null });
  });

  it("lose the key once the link expires", async () => {
    await makeSealed(-1);

    expect(await destroyEndedKeys(db)).toMatchObject([{ path: copy.path }]);
    expect(await findSharedFile(db, "sealed")).toMatchObject({ copy: null });
  });

  it("lose the key once the link is turned off", async () => {
    await makeSealed(1);
    const link = (await listActiveLinks(db, owner)).find(({ isViewOnly }) => isViewOnly)!;
    await revokeLink(db, owner, link.id);

    expect(await destroyEndedKeys(db)).toHaveLength(1);
    expect(await findSharedFile(db, "sealed")).toMatchObject({ copy: null });
  });

  it("offer the copy again until it is deleted from the bucket", async () => {
    await makeSealed(-1);
    const [ended] = await destroyEndedKeys(db);
    expect(await destroyEndedKeys(db)).toEqual([ended]);

    await forgetCopy(db, ended.linkId);
    expect(await destroyEndedKeys(db)).toEqual([]);
  });

  it("only list their copies for the file's owner", async () => {
    await makeSealed(1);

    expect(await listCopyPaths(db, owner, fileId)).toEqual([copy.path]);
    expect(await listCopyPaths(db, "user_other", fileId)).toEqual([]);
  });
});
