"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signInAsDemo } from "@/app/auth-actions";
import { button, errorText, mutedText } from "@/lib/ui";

const options = [
  {
    account: "customer",
    label: "Demo customer",
    detail: "Book a time with a message, and cancel it",
  },
  {
    account: "admin",
    label: "Demo admin",
    detail: "Add services and times, see every booking",
  },
] as const;

// Shown on the sign-in page of the live demo only
export function DemoSignIn() {
  const [state, formAction, pending] = useActionState(signInAsDemo, null);
  const time = useSearchParams().get("time") ?? "";

  return (
    <section aria-labelledby="demo-heading">
      <h2 id="demo-heading" className="font-semibold">
        Try it without signing up
      </h2>
      <p className={`mt-1 text-sm ${mutedText}`}>Everything you change resets every night.</p>

      <div className="mt-4 grid gap-4">
        {options.map((option) => (
          <form key={option.account} action={formAction}>
            <input type="hidden" name="account" value={option.account} />
            <input type="hidden" name="time" value={time} />
            <button
              type="submit"
              disabled={pending}
              aria-describedby={`demo-${option.account}-detail`}
              className={`${button("secondary")} w-full`}>
              {option.label}
            </button>
            <p id={`demo-${option.account}-detail`} className={`mt-1.5 text-sm ${mutedText}`}>
              {option.detail}
            </p>
          </form>
        ))}
      </div>

      <p role="status" className={`mt-2 min-h-5 text-sm ${mutedText}`}>
        {pending ? "Signing in..." : ""}
      </p>
      {state?.error && (
        <p role="alert" className={errorText}>
          {state.error}
        </p>
      )}
    </section>
  );
}
