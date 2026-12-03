import { LogoMark } from "@/components/Logo";
import { DemoSignIn } from "@/components/DemoSignIn";
import { SignInForm } from "@/components/SignInForm";
import { isDemoMode } from "@/lib/demo";
import { card, mutedText } from "@/lib/ui";

export default function SignInPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-12 sm:py-16">
      <div className="mb-6 flex justify-center">
        <LogoMark className="size-11" />
      </div>
      <div className={`${card} sm:p-8`}>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className={`mt-1 mb-6 text-sm ${mutedText}`}>
          Welcome back! Sign in to book a time.
        </p>
        <SignInForm />
        {isDemoMode() && <DemoSignIn />}
      </div>
    </main>
  );
}
