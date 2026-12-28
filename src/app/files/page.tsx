import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";

export const metadata: Metadata = { title: "My files | Expiring File Share" };

export default async function FilesPage() {
  await auth.protect();

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold">My files</h1>
      <p className="mt-4">You have no files yet.</p>
    </main>
  );
}
