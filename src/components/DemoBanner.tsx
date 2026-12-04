import Link from "next/link";
import { isDemoMode } from "@/lib/demo";
import { focusRing } from "@/lib/ui";

// Shown on the live demo only (DEMO_MODE=true), so visitors know how to try it
export function DemoBanner() {
  if (!isDemoMode()) return null;

  return (
    <aside aria-label="Demo" className="border-b border-line bg-brand-soft px-4 py-2 text-center text-sm text-ink">
      This is a demo with example data that resets every night.{" "}
      <Link href="/sign-in" className={`rounded-sm font-semibold text-brand-ink underline underline-offset-4 ${focusRing}`}>
        Try the demo accounts
      </Link>
    </aside>
  );
}
