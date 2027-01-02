import type { Metadata } from "next";
import { after } from "next/server";
import { destroyEndedCopies } from "@/lib/copies";
import { routes } from "@/lib/routes";
import { openSharedFile } from "@/lib/shared-file";
import { LinkGone } from "./link-gone";
import { SharedFileView } from "./shared-file-view";

export const metadata: Metadata = {
  title: "Shared file | Expiring File Share",
  // Keep links out of search results and out of the Referer header.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function SharedFilePage({ params }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const file = await openSharedFile(token);
  after(destroyEndedCopies);

  return (
    <main id="main" className="contents">
      {file ? (
        <SharedFileView
          // Only what the visitor may see. The storage path stays on the server.
          file={{
            name: file.name,
            sizeBytes: file.sizeBytes,
            createdAt: file.createdAt,
            expiresAt: file.expiresAt,
            isViewOnly: file.isViewOnly,
          }}
          linkUrl={routes.shared(token)}
        />
      ) : (
        <LinkGone />
      )}
    </main>
  );
}
