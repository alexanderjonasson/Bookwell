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
    <nav aria-label="Admin" className="mt-6 mb-8 flex gap-1 border-b border-line">
      {links.map((link) => {
        const isCurrent = link.href === current;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isCurrent ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2.5 text-sm transition-colors ${focusRing} ${
              isCurrent ? "border-brand font-semibold text-ink" : "border-transparent text-muted hover:text-ink"
            }`}>
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
