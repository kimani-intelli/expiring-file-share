import Link from "next/link";
import { routes } from "@/lib/routes";
import { AccountControls } from "./account-controls";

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
          <AccountControls />
        </div>
      </nav>
    </header>
  );
}
