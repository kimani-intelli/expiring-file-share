import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { SiteHeader } from "@/components/site-header";
import { routes } from "@/lib/routes";
import "./globals.css";

export const metadata: Metadata = {
  title: "Expiring File Share",
  description: "Share private files with links that expire.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <ClerkProvider
          signInUrl={routes.signIn}
          signUpUrl={routes.signUp}
          signInFallbackRedirectUrl={routes.files}
          signUpFallbackRedirectUrl={routes.files}
          afterSignOutUrl={routes.home}
        >
          <SiteHeader />
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
