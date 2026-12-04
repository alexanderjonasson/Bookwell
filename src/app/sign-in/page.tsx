import type { Metadata } from "next";
import { DemoSignIn } from "@/components/DemoSignIn";
import { SignInForm } from "@/components/SignInForm";
import { isDemoMode } from "@/lib/demo";
import { mutedText } from "@/lib/ui";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  const demo = isDemoMode();

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
      <p className={`mt-2 mb-8 ${mutedText}`}>Sign in to book a time or see your bookings.</p>
      {/* On the demo, most visitors have no account, so the demo comes first */}
      {demo && <DemoSignIn />}
      {demo && (
        <h2 className="mt-10 mb-4 border-t border-line pt-6 font-semibold">Or with your own account</h2>
      )}
      <SignInForm />
    </main>
  );
}
