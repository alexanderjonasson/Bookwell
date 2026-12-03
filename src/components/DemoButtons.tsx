"use client";

import { useActionState } from "react";
import { signInAsDemo } from "@/app/auth-actions";
import { buttonPrimary, buttonSecondary, errorText } from "@/lib/ui";

// The landing page's one-click demo sign-in, as two big buttons.
// Only rendered on the live demo (DEMO_MODE=true).
export function DemoButtons() {
  const [state, formAction, pending] = useActionState(signInAsDemo, null);

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <form action={formAction}>
          <input type="hidden" name="account" value="customer" />
          <button type="submit" disabled={pending} className={`${buttonPrimary} px-5 py-3 text-base`}>
            Try as customer
          </button>
        </form>
        <form action={formAction}>
          <input type="hidden" name="account" value="admin" />
          <button type="submit" disabled={pending} className={`${buttonSecondary} px-5 py-3 text-base`}>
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
