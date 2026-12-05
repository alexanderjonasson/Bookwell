"use client";

import { useActionState } from "react";
import { signInAsDemo } from "@/app/auth-actions";
import { button, errorText } from "@/lib/ui";

export function DemoButtons() {
  const [state, formAction, pending] = useActionState(signInAsDemo, null);

  return (
    <div>
      <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
        <form action={formAction}>
          <input type="hidden" name="account" value="customer" />
          <button type="submit" disabled={pending} className={button("primary", "lg")}>
            Try as customer
          </button>
        </form>
        <form action={formAction}>
          <input type="hidden" name="account" value="admin" />
          <button type="submit" disabled={pending} className={button("secondary", "lg")}>
            Try as admin
          </button>
        </form>
      </div>
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-muted">
        {pending ? "Signing in..." : "No sign-up needed. The demo resets every night."}
      </p>
      {state?.error && (
        <p role="alert" className={errorText}>
          {state.error}
        </p>
      )}
    </div>
  );
}
