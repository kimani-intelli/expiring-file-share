import type { Metadata } from "next";
import { formatBytes } from "@/lib/file-rules";
import { routes } from "@/lib/routes";
import { openSharedFile } from "@/lib/shared-file";

export const metadata: Metadata = {
  title: "Shared file | Expiring File Share",
  // Keep links out of search results and out of the Referer header.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function SharedFilePage({ params }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const file = await openSharedFile(token);

  if (!file) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24">
        <h1 className="text-2xl font-semibold">This link isn&apos;t available</h1>
        <p className="mt-4">
          It may have expired or been turned off. Ask the person who sent it for a new one.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-24">
      <h1 className="text-2xl font-semibold break-words">{file.name}</h1>
      <p className="mt-2 text-neutral-600">{formatBytes(file.sizeBytes)}</p>
      <a
        href={`${routes.shared(token)}/download`}
        className="mt-8 inline-block rounded-md bg-neutral-900 px-4 py-2 text-white"
      >
        Download
      </a>
      <p className="mt-6 text-sm text-neutral-600">
        Only download files from people you trust.
      </p>
    </main>
  );
}
