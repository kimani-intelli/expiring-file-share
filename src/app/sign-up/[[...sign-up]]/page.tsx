import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export const metadata: Metadata = { title: "Sign up | Expiring File Share" };

export default function SignUpPage() {
  return (
    <main className="flex justify-center px-6 py-16">
      <Suspense>
        <SignUp />
      </Suspense>
    </main>
  );
}
