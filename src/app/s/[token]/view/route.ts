import { after } from "next/server";
import { destroyEndedCopies } from "@/lib/copies";
import { openSharedFile } from "@/lib/shared-file";
import { createCopyUrl } from "@/lib/storage";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

/**
 * Gives an open page the key and a short-lived address for the encrypted copy.
 * It is a POST, so link previews and crawlers never ask for a key.
 */
export async function POST(
  _request: Request,
  { params }: RouteContext<"/s/[token]/view">,
) {
  const file = await openSharedFile((await params).token);
  if (!file?.copy) return Response.json({ isLive: false }, { status: 404, headers });

  return Response.json(
    {
      url: await createCopyUrl(file.copy.path),
      key: file.copy.key,
      // A length of time, not a time of day: the visitor's clock may be wrong.
      msLeft: file.expiresAt.getTime() - Date.now(),
      mark: file.linkId.slice(0, 8),
    },
    { headers },
  );
}

/** An open page asks this now and then, in case the owner turned the link off. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/s/[token]/view">,
) {
  const file = await openSharedFile((await params).token);
  after(destroyEndedCopies);
  return Response.json({ isLive: file !== null }, { headers });
}
