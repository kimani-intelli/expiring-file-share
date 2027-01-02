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
  description: "Share a file with a link that stops working when you choose, from a minute to a week.",
};

export const viewport: Viewport = { themeColor: "#f4f0e8" };

// Clerk draws its own forms, so it needs the colors as plain values.
const clerkAppearance = {
  variables: {
    colorPrimary: "#1b1a17",
    colorPrimaryForeground: "#fdfbf7",
    colorForeground: "#1b1a17",
    colorMutedForeground: "#5f594f",
    colorBackground: "#fdfbf7",
    colorInput: "#ffffff",
    colorInputForeground: "#1b1a17",
    colorDanger: "#a33a1d",
    colorRing: "#a33a1d",
    borderRadius: "8px",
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
