import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { getFile } from "@/lib/files";
import { createDownloadUrl } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/files/[id]/download">,
) {
  const { userId } = await auth.protect();
  const { id } = await params;

  const file = await getFile(db, userId, id);
  if (!file) return new Response("File not found.", { status: 404 });

  return new Response(null, {
    status: 302,
    headers: {
      Location: await createDownloadUrl(file.storagePath, file.name),
      "Cache-Control": "no-store",
    },
  });
}
