import type { Metadata } from "next";
import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { darkAppearance, EntryPage } from "@/components/entry-page";

export const metadata: Metadata = { title: "Sign in | Expiring File Share" };

export default function SignInPage() {
  return (
    <EntryPage>
      <Suspense>
        <SignIn appearance={darkAppearance} />
      </Suspense>
    </EntryPage>
  );
}
