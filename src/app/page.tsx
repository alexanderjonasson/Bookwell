import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { DemoButtons } from "@/components/DemoButtons";
import { NextFreeTimes, NextFreeTimesFallback } from "@/components/NextFreeTimes";
import { isDemoMode } from "@/lib/demo";
import { button, link, mutedText, stagger } from "@/lib/ui";

export const metadata: Metadata = {
  title: { absolute: "Bookwell – Online booking for small businesses" },
  description:
    "Customers book a time in seconds and can cancel whenever they like. You stay in control of services, times and every booking.",
};

const steps = [
  ["Add your services", "Give each service a name, a length and a short description, like a 45-minute consultation."],
  ["Open up times", "Pick a date and a start time. The end follows from the service, and overlapping times are refused."],
  ["Customers book", "They choose a time, leave a message if they like, and get a confirmation straight away."],
];

const forCustomers = [
  "See the free times a week at a time",
  "Book in a few clicks, with an optional message",
  "Cancel from the same page if plans change",
  "Works with a keyboard, a screen reader and on any phone",
];

const forBusiness = [
  "Add and remove services and times",
  "See who booked and what they wrote",
  "A week calendar of every time, booked or free",
  "Admin pages that only admins can reach",
];

// What a developer reading the page would want to know
const decisions = [
  ["No double bookings", "The database itself refuses a second booking of a time, even if two customers confirm at the same moment."],
  ["No overlapping times", "An exclusion constraint in Postgres keeps times from overlapping, so the calendar always adds up."],
  ["Roles checked on the server", "Every page and action checks who is signed in on the server, so hiding a button is never the only protection."],
  ["Swedish time everywhere", "Times are kept in Swedish time wherever the server runs, and tested across the daylight saving changes."],
  ["Accessible", "Checked against WCAG 2.1 AA with axe in light and dark mode, with labels, focus rings and a skip link."],
  ["Tested on every change", "Unit tests and end-to-end tests in a real browser run on every pull request before anything is merged."],
];

function CallToAction() {
  // On the live demo visitors sign in with one click; elsewhere they sign up
  return isDemoMode() ?
      <DemoButtons />
    : <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
        <Link href="/book" className={button("primary", "lg")}>
          Book a time
        </Link>
        <Link href="/sign-up" className={button("secondary", "lg")}>
          Create account
        </Link>
      </div>;
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {items.map((item) => (
        <li key={item} className="grid grid-cols-[1rem_1fr] gap-2">
          <span aria-hidden="true" className="mt-[0.6rem] h-px w-2.5 bg-brand" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function LandingPage() {
  return (
    <main>
      {/* A plum band with the pitch beside the real next free times, set out
          like a page in an appointment book */}
      <div className="border-b border-line bg-brand-soft">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1fr] lg:py-20">
          <div className="text-center lg:text-left">
            <h1 className="rise font-serif mx-auto max-w-[16ch] text-5xl leading-[1.05] text-balance sm:text-6xl lg:mx-0 lg:text-7xl">
              Booking for small businesses
            </h1>
            <p style={stagger(1)} className={`rise mx-auto mt-6 max-w-[46ch] text-lg text-pretty lg:mx-0 ${mutedText}`}>
              Customers pick a free time and book it in seconds, and can
              cancel whenever they like. You decide which services and times
              there are, and see every booking.
            </p>
            <div style={stagger(2)} className="rise mt-8">
              <CallToAction />
            </div>
          </div>

          <div className="mx-auto w-full max-w-xl">
            <Suspense fallback={<NextFreeTimesFallback />}>
              <NextFreeTimes />
            </Suspense>
          </div>
        </div>
      </div>

      <section aria-labelledby="how-it-works" className="border-t border-line">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <h2 id="how-it-works" className="font-serif text-3xl">
            How it works
          </h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="reveal border-t-2 border-ink pt-4">
                <h3 className="font-semibold">
                  <span className="mr-2 tabular-nums text-brand-ink">{i + 1}.</span>
                  {title}
                </h3>
                <p className={`mt-2 ${mutedText}`}>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-label="What you get" className="border-t border-line bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-2">
          <div className="reveal">
            <h2 className="font-serif text-3xl">For your customers</h2>
            <List items={forCustomers} />
          </div>
          <div className="reveal">
            <h2 className="font-serif text-3xl">For you</h2>
            <List items={forBusiness} />
          </div>
        </div>
      </section>

      <section aria-labelledby="how-its-built" className="border-t border-line">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <h2 id="how-its-built" className="font-serif text-3xl">
            How it&apos;s built
          </h2>
          <p className={`mt-3 max-w-[60ch] ${mutedText}`}>
            Next.js, TypeScript and PostgreSQL. The parts that matter when real
            people rely on it are handled where they can&apos;t be skipped.{" "}
            <Link href="https://github.com/alexanderjonasson/Bookwell" className={link}>
              Read the code on GitHub
            </Link>
          </p>
          <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {decisions.map(([term, text]) => (
              <div key={term} className="reveal border-t border-line pt-4">
                <dt className="font-semibold">{term}</dt>
                <dd className={`mt-1 ${mutedText}`}>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
