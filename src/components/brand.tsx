import Link from "next/link";
import { routes } from "@/lib/routes";

/** A page whose right edge is breaking up. */
export function Brand() {
  return (
    <Link
      href={routes.home}
      className="brand flex min-h-11 items-center gap-2.5 font-semibold tracking-[-0.02em]"
    >
      <svg viewBox="0 0 26 24" width="26" height="24" fill="currentColor" aria-hidden="true">
        <path d="M1 1h11v22H1z" />
        <path d="M13.5 1h4v4h-4zM13.5 6.5h4v4h-4zM13.5 12h4v4h-4zM13.5 19h4v4h-4zM19 6.5h3v3h-3zM19 13h3v3h-3z" />
        <path d="M23.5 11h2v2h-2zM19.5 19.5h2v2h-2z" fill="var(--color-accent)" />
      </svg>
      <span className="max-sm:sr-only">Expiring File Share</span>
    </Link>
  );
}
