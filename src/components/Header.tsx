import Link from "next/link";
import { getSession } from "@/lib/dal";
import { signOut } from "@/app/auth-actions";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { button, buttonGhost, focusRing, mutedText } from "@/lib/ui";

export async function Header() {
  const session = await getSession();

  return (
    <header className="border-b border-line bg-bg">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className={`flex items-center gap-2 rounded-sm ${focusRing}`}>
          <LogoMark />
          {/* On narrow phones only the mark shows; the name is still read out */}
          <span className="text-xl font-bold tracking-[-0.03em] max-sm:sr-only">Bookwell</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
            {/* Hidden on phones, where the space is needed and the landing page links there */}
            <Link href="/book" className={`${buttonGhost} max-sm:hidden`}>
              Book a time
            </Link>
            {session ?
              <>
                <span className={`mr-1 hidden text-sm md:inline ${mutedText}`}>
                  {session.user.name}
                </span>
                {session.user.role === "admin" && (
                  <Link href="/admin" className={buttonGhost}>
                    Admin
                  </Link>
                )}
                <form action={signOut}>
                  <button type="submit" className={buttonGhost}>
                    Sign out
                  </button>
                </form>
              </>
            : <>
                <Link href="/sign-in" className={buttonGhost}>
                  Sign in
                </Link>
                <Link href="/sign-up" className={button("primary", "sm")}>
                  Create account
                </Link>
              </>
            }
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
