import { clerkMiddleware } from "@clerk/nextjs/server";
import { routes } from "@/lib/routes";

// This only makes the session available. Each page and route handler decides
// for itself whether to require sign-in, so share links can stay public.
export default clerkMiddleware({
  signInUrl: routes.signIn,
  signUpUrl: routes.signUp,
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
