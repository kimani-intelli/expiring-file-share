import type { Metadata } from "next";
import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = { title: "Sign in | Expiring File Share" };

export default function SignInPage() {
  return (
    <main className="flex justify-center px-6 py-16">
      <Suspense>
        <SignIn />
      </Suspense>
    </main>
  );
}
