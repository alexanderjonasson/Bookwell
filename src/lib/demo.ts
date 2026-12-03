// The shared demo accounts on the live demo. Visitors sign in to them with
// one click on the sign-in page, so the password never has to be typed.
// Nobody can change or delete them, because the auth endpoints that would
// allow it are closed (see auth-paths.ts), and the demo resets every night.

export const DEMO_PASSWORD = "demo-password";

export const DEMO_ACCOUNTS = {
  admin: { email: "admin@example.com", label: "Demo admin", redirectTo: "/admin" },
  customer: { email: "customer@example.com", label: "Demo customer", redirectTo: "/book" },
} as const;

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

// Only the live demo sets DEMO_MODE=true. Everywhere else the demo
// sign-in is switched off, so it can never become a way into a real site.
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

export function isDemoAccount(value: unknown): value is DemoAccount {
  return typeof value === "string" && Object.hasOwn(DEMO_ACCOUNTS, value);
}
