import Link from "next/link";
import { LogoMark } from "./Logo";
import { link, mutedText } from "@/lib/ui";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-6" />
          <span className="font-semibold">Bookwell</span>
          <span className={mutedText}>· Booking made simple</span>
        </div>
        <p className={mutedText}>
          A portfolio project by{" "}
          <Link href="https://github.com/alexanderjonasson" className={link}>
            Alexander Jonasson
          </Link>
          {" · "}
          <Link href="https://github.com/alexanderjonasson/Bookwell" className={link}>
            Source code
          </Link>
        </p>
      </div>
    </footer>
  );
}
