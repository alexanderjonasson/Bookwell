"use client";

import Link from "next/link";
import { button, mutedText } from "@/lib/ui";

// Shown when a page throws, for example when the database can't be reached
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-24 text-center">
      <h1 className="font-serif text-3xl">Something went wrong</h1>
      <p className={`mt-3 ${mutedText}`}>
        The page couldn&apos;t be loaded. Your bookings are safe. Try again in a moment.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" onClick={reset} className={button("primary")}>
          Try again
        </button>
        <Link href="/" className={button("secondary")}>
          Go to the start page
        </Link>
      </div>
    </main>
  );
}
