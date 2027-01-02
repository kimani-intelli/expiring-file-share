import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { formatBytes, MAX_USER_BYTES } from "@/lib/file-rules";
import { listFiles } from "@/lib/files";
import { listActiveLinks } from "@/lib/links";
import { getStorageUsed } from "@/lib/uploads";
import { FileList } from "./file-list";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "My files | Expiring File Share" };

export default async function FilesPage() {
  const { userId } = await auth.protect();
  const [files, links, storageUsed] = await Promise.all([
    listFiles(db, userId),
    listActiveLinks(db, userId),
    getStorageUsed(db, userId),
  ]);

  return (
    <main id="main" className="wrap max-w-5xl pt-8 pb-24 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h1 className="title">My files</h1>
        <div className="w-full sm:w-64">
          <p id="storage" className="font-semibold tabular-nums">
            {formatBytes(storageUsed)} of {formatBytes(MAX_USER_BYTES)} used
          </p>
          <meter
            aria-labelledby="storage"
            max={MAX_USER_BYTES}
            high={MAX_USER_BYTES * 0.9}
            value={storageUsed}
            className="bar mt-2"
          />
        </div>
      </div>
      <div className="mt-8 mb-10">
        <UploadForm />
      </div>
      <FileList files={files} links={links} />
    </main>
  );
}
