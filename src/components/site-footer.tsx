import Link from "next/link";
import { routes } from "@/lib/routes";
import { Brand } from "./brand";

export function SiteFooter() {
  return (
    <footer className="bg-paper-deep">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8">
        <Brand />
        <div className="flex flex-wrap gap-x-7">
          <Link href={routes.signIn} className="text-link">
            Sign in
          </Link>
          <a
            href="https://github.com/kimani-intelli/expiring-file-share"
            className="text-link"
          >
            See the code on GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
