import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { listFiles } from "@/lib/files";
import { listActiveLinks } from "@/lib/links";
import { FileList } from "./file-list";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "My files | Expiring File Share" };

export default async function FilesPage() {
  const { userId } = await auth.protect();
  const [files, links] = await Promise.all([
    listFiles(db, userId),
    listActiveLinks(db, userId),
  ]);

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-12">
      <h1 className="text-2xl font-semibold">My files</h1>
      <UploadForm />
      <FileList files={files} links={links} />
    </main>
  );
}
