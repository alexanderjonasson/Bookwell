import { LogoMark } from "@/components/Logo";
import { SignUpForm } from "@/components/SignUpForm";
import { card, mutedText } from "@/lib/ui";

export default function SignUpPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-12 sm:py-16">
      <div className="mb-6 flex justify-center">
        <LogoMark className="size-11" />
      </div>
      <div className={`${card} sm:p-8`}>
        <h1 className="text-2xl font-semibold tracking-tight">Create account</h1>
        <p className={`mt-1 mb-6 text-sm ${mutedText}`}>
          It only takes a minute.
        </p>
        <SignUpForm />
      </div>
    </main>
  );
}
