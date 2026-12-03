import Link from "next/link";
import { isDemoMode } from "@/lib/demo";

// Shown on the live demo only (DEMO_MODE=true), so visitors know how to try it
export function DemoBanner() {
  if (!isDemoMode()) return null;

  return (
    <aside
      aria-label="Demo"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
      <strong>This is a demo.</strong>{" "}
      <Link
        href="/sign-in"
        className="rounded font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
        Try it with one click
      </Link>{" "}
      on the sign-in page. All data resets every night.
    </aside>
  );
}
