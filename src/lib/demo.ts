// Shared demo accounts for the live demo. They can't be changed or deleted
// (see auth-paths.ts), and the data resets every night.

export const DEMO_PASSWORD = "demo-password";

export const DEMO_ACCOUNTS = {
  admin: { email: "admin@example.com", label: "Demo admin", redirectTo: "/admin" },
  customer: { email: "customer@example.com", label: "Demo customer", redirectTo: "/book" },
} as const;

// Everyone the seed script creates; the rest signed up themselves
export const DEMO_USERS = [
  { name: "Demo Admin", email: DEMO_ACCOUNTS.admin.email, role: "admin" },
  { name: "Demo Customer", email: DEMO_ACCOUNTS.customer.email, role: "customer" },
  { name: "Sara Lind", email: "sara@example.com", role: "customer" },
  { name: "Jonas Berg", email: "jonas@example.com", role: "customer" },
] as const;

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

// Only the live demo sets DEMO_MODE=true
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

// Anyone can open the demo admin, so it must not show the name, email or
// message of a visitor who made an account of their own
export function canSeeCustomer(viewerEmail: string, customerEmail: string): boolean {
  if (!isDemoMode() || viewerEmail !== DEMO_ACCOUNTS.admin.email) return true;
  return DEMO_USERS.some((user) => user.email === customerEmail);
}

export function isDemoAccount(value: unknown): value is DemoAccount {
  return typeof value === "string" && Object.hasOwn(DEMO_ACCOUNTS, value);
}
