import type { Metadata } from "next";
import { after } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { destroyEndedCopies } from "@/lib/copies";
import { db } from "@/lib/db";
import { listFiles } from "@/lib/files";
import { listActiveLinks } from "@/lib/links";
import { getStorageUsed } from "@/lib/uploads";
import { FilesView } from "./files-view";

export const metadata: Metadata = { title: "My files | Expiring File Share" };

export default async function FilesPage() {
  const { userId } = await auth.protect();
  after(destroyEndedCopies);
  const [files, links, storageUsed] = await Promise.all([
    listFiles(db, userId),
    listActiveLinks(db, userId),
    getStorageUsed(db, userId),
  ]);

  return (
    <FilesView
      // Only what the page shows. The storage path stays on the server.
      files={files.map(({ id, name, sizeBytes, createdAt }) => ({
        id,
        name,
        sizeBytes,
        createdAt,
      }))}
      links={links}
      storageUsed={storageUsed}
    />
  );
}
