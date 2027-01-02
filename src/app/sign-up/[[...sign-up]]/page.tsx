import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { EntryPage } from "@/components/entry-page";

export const metadata: Metadata = { title: "Sign up | Expiring File Share" };

export default function SignUpPage() {
  return (
    <EntryPage>
      <Suspense>
        <SignUp />
      </Suspense>
    </EntryPage>
  );
}
