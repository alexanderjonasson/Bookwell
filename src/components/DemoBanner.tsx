import Link from "next/link";
import { isDemoMode } from "@/lib/demo";
import { focusRing } from "@/lib/ui";

// Shown on the live demo only (DEMO_MODE=true), so visitors know how to try it
export function DemoBanner() {
  if (!isDemoMode()) return null;

  return (
    <aside
      aria-label="Demo"
      className="bg-ink px-4 py-2 text-center text-sm text-bg">
      <strong className="font-semibold">This is a demo.</strong>{" "}
      <Link href="/sign-in" className={`rounded font-semibold underline underline-offset-4 ${focusRing}`}>
        Try it with one click
      </Link>{" "}
      on the sign-in page. All data resets every night.
    </aside>
  );
}
