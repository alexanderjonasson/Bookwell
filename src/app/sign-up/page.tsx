import type { Metadata } from "next";
import { SignUpForm } from "@/components/SignUpForm";
import { mutedText } from "@/lib/ui";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight">Create account</h1>
      <p className={`mt-2 mb-8 ${mutedText}`}>
        You need an account to book, so you can see and cancel your bookings.
      </p>
      <SignUpForm />
    </main>
  );
}
