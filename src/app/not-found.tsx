import Link from "next/link";
import { button, mutedText } from "@/lib/ui";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-24 text-center">
      <p className="font-serif text-7xl text-brand-ink">404</p>
      <h1 className="mt-4 font-serif text-3xl">This page doesn&apos;t exist</h1>
      <p className={`mt-3 ${mutedText}`}>The link may be old, or the time it pointed to has been removed.</p>
      <Link href="/book" className={`mt-8 ${button("primary")}`}>
        See the free times
      </Link>
    </main>
  );
}
