import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Expiring File Share",
  description: "Share private files with links that expire.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
