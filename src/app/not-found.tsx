import Link from "next/link";
import { routes } from "@/lib/routes";

export default function NotFound() {
  return (
    <main id="main" className="wrap grid min-h-[70svh] content-center justify-items-center text-center">
      <h1 className="title">There’s no page here.</h1>
      <p className="mt-4 mb-8 max-w-[40ch] text-lg">
        The address may be wrong, or the page may have moved.
      </p>
      <Link href={routes.home} className="btn btn-ink">
        Go to the home page
      </Link>
    </main>
  );
}
