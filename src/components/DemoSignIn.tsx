"use client";

import { useActionState } from "react";
import { signInAsDemo } from "@/app/auth-actions";
import { buttonSecondary, errorText, mutedText } from "@/lib/ui";

const options = [
  {
    account: "admin",
    label: "Demo admin",
    detail: "Add services and times, see every booking",
  },
  {
    account: "customer",
    label: "Demo customer",
    detail: "Book a time with a message, and cancel it",
  },
] as const;

// Shown on the sign-in page of the live demo only
export function DemoSignIn() {
  const [state, formAction, pending] = useActionState(signInAsDemo, null);

  return (
    <section
      aria-labelledby="demo-heading"
      className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
      <h2 id="demo-heading" className="text-sm font-semibold">
        Demo accounts
      </h2>
      <p className={`mt-1 text-sm ${mutedText}`}>
        Try the app without signing up. Everything resets every night.
      </p>
      {pending && (
        <p role="status" className={`mt-2 text-sm ${mutedText}`}>
          Signing in...
        </p>
      )}

      <div className="mt-3 grid gap-2">
        {options.map((option) => (
          <form key={option.account} action={formAction} className="flex flex-col gap-1">
            <input type="hidden" name="account" value={option.account} />
            <button
              type="submit"
              disabled={pending}
              aria-describedby={`demo-${option.account}-detail`}
              className={`${buttonSecondary} w-full`}>
              {option.label}
            </button>
            <p id={`demo-${option.account}-detail`} className={`text-xs ${mutedText}`}>
              {option.detail}
            </p>
          </form>
        ))}
      </div>

      {state?.error && (
        <p role="alert" className={`mt-3 ${errorText}`}>
          {state.error}
        </p>
      )}
    </section>
  );
}
