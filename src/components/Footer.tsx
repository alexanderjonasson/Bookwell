import Link from "next/link";
import { link, mutedText } from "@/lib/ui";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <p className={`mx-auto w-full max-w-6xl px-4 py-8 text-sm sm:px-6 ${mutedText}`}>
        Bookwell is a portfolio project by{" "}
        <Link href="https://github.com/alexanderjonasson" className={link}>
          Alexander Jonasson
        </Link>
        . The{" "}
        <Link href="https://github.com/alexanderjonasson/Bookwell" className={link}>
          source code is on GitHub
        </Link>
        .
      </p>
    </footer>
  );
}
