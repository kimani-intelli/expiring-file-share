"use client";

import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { routes } from "@/lib/routes";

/**
 * Reads the session in the browser. The header also appears on pages that the
 * proxy skips, such as a missing image, where the server has no session.
 */
export function AccountControls() {
  return (
    <>
      <Show when="signed-out">
        <Link href={routes.signIn} className="text-link no-underline hover:underline">
          Sign in
        </Link>
        <Link href={routes.signUp} className="btn btn-ink btn-small">
          Sign up
        </Link>
      </Show>
      <Show when="signed-in">
        <Link href={routes.files} className="text-link no-underline hover:underline">
          My files
        </Link>
        <UserButton />
      </Show>
    </>
  );
}
