import { connection } from "next/server";
import { destroyEndedCopies } from "@/lib/copies";

/**
 * Vercel calls this once a day, for links that ended with nobody around to
 * notice. It only destroys copies that are already out of reach, so it is safe
 * for anyone to call.
 */
export async function GET(): Promise<Response> {
  await connection();
  await destroyEndedCopies();
  return new Response(null, { status: 204 });
}
