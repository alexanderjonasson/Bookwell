"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { pathAfterSignIn } from "@/lib/bookings";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemoAccount, isDemoMode } from "@/lib/demo";
import { clearFailedSignIns, reserveSignInAttempt } from "@/lib/sign-in-limit";
import { reserveSignUp } from "@/lib/sign-up-limit";

// The typed values are sent back on error, so the form can show them again
// (React empties a form after its action has run)
export type AuthFormState = { error: string; name?: string; email?: string } | null;

export async function signUp(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!name || name.length > 100) {
    return { error: "Enter a name of at most 100 characters", name, email };
  }
  if (!(await reserveSignUp())) {
    return { error: "Too many new accounts from your network. Try again in an hour.", name, email };
  }

  try {
    await auth.api.signUpEmail({
      body: { name, email, password },
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      return { error: error.message, name, email };
    }
    throw error;
  }

  redirect(pathAfterSignIn(formData.get("time")));
}

export async function signIn(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!(await reserveSignInAttempt(email))) {
    return { error: "Too many failed sign-ins. Try again in 15 minutes.", email };
  }

  try {
    await auth.api.signInEmail({
      body: { email, password },
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      return { error: error.message, email };
    }
    throw error;
  }

  await clearFailedSignIns(email);
  redirect(pathAfterSignIn(formData.get("time")));
}

export type DemoSignInState = { error: string } | null;

// One-click sign-in to a shared demo account. Only works on the live demo.
export async function signInAsDemo(
  _prevState: DemoSignInState,
  formData: FormData,
): Promise<DemoSignInState> {
  const account = formData.get("account");
  if (!isDemoMode() || !isDemoAccount(account)) {
    return { error: "Demo sign-in is not available" };
  }

  const { email, redirectTo } = DEMO_ACCOUNTS[account];
  try {
    await auth.api.signInEmail({
      body: { email, password: DEMO_PASSWORD },
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      return { error: "The demo account is not set up yet. Please try again later." };
    }
    throw error;
  }

  redirect(account === "customer" ? pathAfterSignIn(formData.get("time")) : redirectTo);
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}
