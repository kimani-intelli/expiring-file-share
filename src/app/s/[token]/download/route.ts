import { routes } from "@/lib/routes";
import { openSharedFile } from "@/lib/shared-file";
import { createDownloadUrl } from "@/lib/storage";

/** Checks the link again, because it may have expired since the page loaded. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/s/[token]/download">,
) {
  const { token } = await params;
  const file = await openSharedFile(token);

  return new Response(null, {
    status: 302,
    headers: {
      // An unavailable link goes back to its page, which explains the problem.
      Location: file
        ? await createDownloadUrl(file.storagePath, file.name)
        : routes.shared(encodeURIComponent(token)),
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
