import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoSignIn } from "@/components/DemoSignIn";
import { SignInForm } from "@/components/SignInForm";
import { isDemoMode } from "@/lib/demo";
import { mutedText } from "@/lib/ui";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  const demo = isDemoMode();

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12 sm:py-16">
      <h1 className="font-serif text-3xl">Sign in</h1>
      <p className={`mt-2 mb-8 ${mutedText}`}>Sign in to book a time or see your bookings.</p>
      {/* The picked time is in the address, which is only known on request */}
      <Suspense fallback={<p className={mutedText}>Loading...</p>}>
        {/* On the demo, most visitors have no account, so the demo comes first */}
        {demo && <DemoSignIn />}
        {demo && (
          <h2 className="mt-10 mb-4 border-t border-line pt-6 font-semibold">Or with your own account</h2>
        )}
        <SignInForm />
      </Suspense>
    </main>
  );
}
