import Link from "next/link";
import { routes } from "@/lib/routes";
import { Brand } from "./brand";

export function SiteFooter() {
  return (
    <footer className="on-dark bg-night text-ivory">
      <div className="wrap">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-ivory/15 py-7">
          <Brand />
          <div className="flex flex-wrap gap-x-7">
            <Link href={routes.signIn} className="nav-link">
              Sign in
            </Link>
            <a
              href="https://github.com/kimani-intelli/expiring-file-share"
              className="nav-link"
            >
              Code on GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
