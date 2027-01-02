import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ClerkProvider } from "@clerk/nextjs";
import { SiteHeader } from "@/components/site-header";
import { routes } from "@/lib/routes";
import "./globals.css";
import "./app.css";
import "./landing.css";

const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Expiring File Share",
  description: "Share a file with a link that stops working after an hour, a day or a week.",
};

export const viewport: Viewport = { themeColor: "#eae6da" };

// Clerk draws its own forms, so it needs the colors as plain values.
const clerkAppearance = {
  variables: {
    colorPrimary: "#1f1e1c",
    colorPrimaryForeground: "#f8f5ec",
    colorForeground: "#1f1e1c",
    colorMutedForeground: "#55504a",
    colorBackground: "#f8f5ec",
    colorInput: "#ffffff",
    colorInputForeground: "#1f1e1c",
    colorDanger: "#98331f",
    colorRing: "#5f7fa6",
    borderRadius: "10px",
    fontFamily: "var(--font-jakarta), ui-sans-serif, system-ui, sans-serif",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="font-sans">
        <ClerkProvider
          appearance={clerkAppearance}
          signInUrl={routes.signIn}
          signUpUrl={routes.signUp}
          signInFallbackRedirectUrl={routes.files}
          signUpFallbackRedirectUrl={routes.files}
          afterSignOutUrl={routes.home}
        >
          <a
            href="#main"
            className="btn btn-ink fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0"
          >
            Skip to content
          </a>
          <SiteHeader />
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
