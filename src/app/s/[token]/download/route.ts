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
  const canDownload = file !== null && !file.isViewOnly;

  return new Response(null, {
    status: 302,
    headers: {
      // Any other link goes back to its page, which shows what it allows.
      Location: canDownload
        ? await createDownloadUrl(file.storagePath, file.name)
        : routes.shared(encodeURIComponent(token)),
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
