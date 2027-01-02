import Link from "next/link";
import { routes } from "@/lib/routes";

/** A ticket with its last stub coming loose. */
export function BrandMark() {
  return (
    <svg viewBox="0 0 40 32" width="40" height="32" aria-hidden="true">
      <path
        d="M4 5h16.5a4 4 0 0 0 4 4v14a4 4 0 0 0-4 4H4a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z"
        fill="currentColor"
      />
      <path
        className="brand-stub"
        d="M26.5 9a4 4 0 0 0 4-4H35a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3h-4.5a4 4 0 0 0-4-4z"
        fill="var(--color-clay)"
      />
    </svg>
  );
}

export function Brand() {
  return (
    <Link
      href={routes.home}
      className="brand flex min-h-11 items-center gap-2.5 font-extrabold tracking-[-0.02em]"
    >
      <BrandMark />
      <span className="max-sm:sr-only">Expiring File Share</span>
    </Link>
  );
}
