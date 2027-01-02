import type { Metadata } from "next";
import { routes } from "@/lib/routes";
import { openSharedFile } from "@/lib/shared-file";
import { LinkGone } from "./link-gone";
import { SharedTicket } from "./shared-ticket";

export const metadata: Metadata = {
  title: "Shared file | Expiring File Share",
  // Keep links out of search results and out of the Referer header.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function SharedFilePage({ params }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const file = await openSharedFile(token);

  return (
    <main id="main" className="wrap shared">
      {file ? (
        <SharedTicket
          // Only what the visitor may see. The storage path stays on the server.
          file={{
            name: file.name,
            sizeBytes: file.sizeBytes,
            createdAt: file.createdAt,
            expiresAt: file.expiresAt,
          }}
          downloadUrl={`${routes.shared(token)}/download`}
        />
      ) : (
        <LinkGone />
      )}
    </main>
  );
}
