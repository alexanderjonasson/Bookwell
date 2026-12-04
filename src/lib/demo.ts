// Shared demo accounts for the live demo. They can't be changed or deleted
// (see auth-paths.ts), and the data resets every night.

export const DEMO_PASSWORD = "demo-password";

export const DEMO_ACCOUNTS = {
  admin: { email: "admin@example.com", label: "Demo admin", redirectTo: "/admin" },
  customer: { email: "customer@example.com", label: "Demo customer", redirectTo: "/book" },
} as const;

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

// Only the live demo sets DEMO_MODE=true
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

export function isDemoAccount(value: unknown): value is DemoAccount {
  return typeof value === "string" && Object.hasOwn(DEMO_ACCOUNTS, value);
}
