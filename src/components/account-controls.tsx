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
        <Link href={routes.signIn}>Sign in</Link>
        <Link
          href={routes.signUp}
          className="rounded-md bg-neutral-900 px-4 py-2 text-white"
        >
          Sign up
        </Link>
      </Show>
      <Show when="signed-in">
        <Link href={routes.files}>My files</Link>
        <UserButton />
      </Show>
    </>
  );
}
