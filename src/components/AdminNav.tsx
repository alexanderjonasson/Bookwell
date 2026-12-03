import Link from "next/link";
import { focusRing } from "@/lib/ui";

const links = [
  { href: "/admin", label: "Times" },
  { href: "/admin/calendar", label: "Calendar" },
  { href: "/admin/services", label: "Services" },
] as const;

type AdminPage = (typeof links)[number]["href"];

// Tabs between the admin pages. aria-current tells screen readers
// which page is open.
export function AdminNav({ current }: { current: AdminPage }) {
  return (
    <nav aria-label="Admin" className="mt-4 mb-8 inline-flex gap-1 rounded-xl bg-surface-2 p-1">
      {links.map((link) => {
        const isCurrent = link.href === current;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isCurrent ? "page" : undefined}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${focusRing} ${
              isCurrent ?
                "bg-surface text-ink shadow-sm ring-1 ring-line"
              : "text-muted hover:text-ink"
            }`}>
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
