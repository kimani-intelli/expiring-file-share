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
        <Link href={routes.signIn} className="nav-link">
          Sign in
        </Link>
        <Link href={routes.signUp} className="btn btn-header btn-small">
          Sign up
        </Link>
      </Show>
      <Show when="signed-in">
        <Link href={routes.files} className="nav-link">
          My files
        </Link>
        {/* The app has no API, so users have no use for keys. */}
        <UserButton userProfileProps={{ apiKeysProps: { hide: true } }} />
      </Show>
    </>
  );
}
