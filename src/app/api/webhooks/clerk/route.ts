import { verifyWebhook } from "@clerk/nextjs/webhooks";
import type { NextRequest } from "next/server";
import { withTransaction } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { deleteAllFiles } from "@/lib/files";
import { removeAllStoredFiles } from "@/lib/storage";

/** Clerk calls this when an account changes. The signature proves it was Clerk. */
export async function POST(request: NextRequest): Promise<Response> {
  const signingSecret = requireEnv("CLERK_WEBHOOK_SIGNING_SECRET");

  let event;
  try {
    event = await verifyWebhook(request, { signingSecret });
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (event.type === "user.deleted" && event.data.id) {
    const userId = event.data.id;
    // If the bucket fails, the rows come back and Clerk sends the webhook again.
    await withTransaction(async (tx) => {
      await deleteAllFiles(tx, userId);
      await removeAllStoredFiles(userId);
    });
  }

  return new Response(null, { status: 204 });
}
