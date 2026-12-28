import { Suspense } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { routes } from "@/lib/routes";

export function SiteHeader() {
  return (
    <header className="border-b border-neutral-200">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6"
      >
        <Link href={routes.home} className="font-semibold">
          Expiring File Share
        </Link>
        <div className="flex items-center gap-4">
          {/* Reads the session, so it streams in while the rest stays static. */}
          <Suspense>
            <AccountControls />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}

function AccountControls() {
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
