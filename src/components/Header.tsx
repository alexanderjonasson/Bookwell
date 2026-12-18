import Link from "next/link";
import { getSession } from "@/lib/dal";
import { signOut } from "@/app/auth-actions";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { focusRing, mutedText } from "@/lib/ui";

// The header's links hang from the top edge like index tabs on a binder.
// Pointing at a tab pulls it down a little (.index-tab in globals.css).
const tab = `index-tab inline-flex items-center rounded-b-lg border border-t-0 border-line bg-surface px-4 pt-5 pb-2.5 text-sm font-medium shadow-[0_8px_14px_-12px_rgb(43_16_41/0.5)] hover:bg-brand-soft hover:text-brand-ink ${focusRing}`;
const brandTab = `index-tab inline-flex items-center rounded-b-lg bg-brand px-4 pt-5 pb-2.5 text-sm font-semibold text-on-brand shadow-[0_8px_14px_-12px_rgb(43_16_41/0.6)] ${focusRing}`;

export async function Header() {
  const session = await getSession();

  return (
    <header className="bg-bg">
      <div className="flex w-full items-start justify-between gap-4 px-4 sm:px-8 lg:px-12">
        {/* The logo is the book's ribbon, hanging from the top like the tabs */}
        <Link href="/" className={`flex items-start gap-2.5 rounded-sm ${focusRing}`}>
          <LogoMark className="h-12 w-6" />
          {/* On narrow phones only the mark shows; the name is still read out */}
          <span className="pt-4 text-xl font-bold tracking-[-0.03em] max-sm:sr-only">Bookwell</span>
        </Link>

        <div className="flex items-start gap-1.5 sm:gap-2">
          <nav aria-label="Main" className="flex items-start gap-1.5 sm:gap-2">
            {/* Hidden on phones, where the space is needed and the landing page links there */}
            <Link href="/book" className={`${tab} max-sm:hidden`}>
              Book a time
            </Link>
            {session ?
              <>
                <span className={`hidden pt-5 pr-1 text-sm md:inline ${mutedText}`}>{session.user.name}</span>
                {session.user.role === "admin" && (
                  <Link href="/admin" className={tab}>
                    Admin
                  </Link>
                )}
                <form action={signOut}>
                  <button type="submit" className={tab}>
                    Sign out
                  </button>
                </form>
              </>
            : <>
                <Link href="/sign-in" className={tab}>
                  Sign in
                </Link>
                <Link href="/sign-up" className={brandTab}>
                  Create account
                </Link>
              </>
            }
          </nav>
          <div className="index-tab rounded-b-lg border border-t-0 border-line bg-surface px-1 pt-3 pb-1">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
