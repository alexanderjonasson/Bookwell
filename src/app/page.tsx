import type { Metadata } from "next";
import Link from "next/link";
import { DemoButtons } from "@/components/DemoButtons";
import { ProductPreview } from "@/components/ProductPreview";
import { isDemoMode } from "@/lib/demo";
import { buttonPrimary, buttonSecondary, card, eyebrow, link, mutedText } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Bookwell – Online booking for small businesses",
  description:
    "Customers book a time in seconds and can cancel whenever they like. You stay in control of services, times and every booking.",
};

const steps = [
  {
    title: "Add your services",
    text: "Give each service a name, a length and a short description, like a 45-minute consultation.",
  },
  {
    title: "Open up times",
    text: "Pick a date and a start time. The end follows from the service, and overlapping times are refused.",
  },
  {
    title: "Customers book",
    text: "They choose a time, leave a message if they like, and get a confirmation straight away.",
  },
];

const forCustomers = [
  "See every free time, grouped by day",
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

type Highlight = { title: string; text: string; icon: React.ReactNode };

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  className: "size-5",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const highlights: Highlight[] = [
  {
    title: "No double bookings",
    text: "The database itself refuses a second booking of a time, even if two customers confirm at the same moment.",
    icon: (
      <svg {...iconProps}>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M9 13.5l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: "No overlapping times",
    text: "An exclusion constraint in Postgres keeps times from overlapping, so the calendar always adds up.",
    icon: (
      <svg {...iconProps}>
        <path d="M4 8h10M4 16h10M18 6v4M18 14v4" />
      </svg>
    ),
  },
  {
    title: "Roles checked on the server",
    text: "Every page and action checks who is signed in on the server, so hiding a button is never the only protection.",
    icon: (
      <svg {...iconProps}>
        <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    title: "Accessible",
    text: "Checked against WCAG 2.1 AA with axe in light and dark mode, with labels, focus rings and a skip link.",
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="4.5" r="1.5" />
        <path d="M5 8.5 12 10l7-1.5M12 10v4l-3 6M12 14l3 6" />
      </svg>
    ),
  },
  {
    title: "The right time, every time",
    text: "Times are kept in Swedish time wherever the server runs, and tested across the daylight saving changes.",
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </svg>
    ),
  },
  {
    title: "Tested on every change",
    text: "Unit tests and end-to-end tests in a real browser run on every pull request before anything is merged.",
    icon: (
      <svg {...iconProps}>
        <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" />
        <path d="M7.5 15h9" />
      </svg>
    ),
  },
];

function CallToAction() {
  // On the live demo visitors sign in with one click; elsewhere they sign up
  return isDemoMode() ?
      <DemoButtons />
    : <div className="flex flex-wrap gap-3">
        <Link href="/book" className={`${buttonPrimary} px-5 py-3 text-base`}>
          Book a time
        </Link>
        <Link href="/sign-up" className={`${buttonSecondary} px-5 py-3 text-base`}>
          Create account
        </Link>
      </div>;
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 10.5 3.2 3.2L15 7" />
          </svg>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function LandingPage() {
  return (
    <main>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:py-24">
          <div>
            <p className={eyebrow}>Bookwell</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Online booking for small businesses
            </h1>
            <p className={`mt-5 max-w-xl text-lg text-pretty ${mutedText}`}>
              Customers book a time in seconds and can cancel whenever they
              like. You stay in control of services, times and every booking.
            </p>
            <div className="mt-8">
              <CallToAction />
            </div>
            <p className={`mt-6 text-sm ${mutedText}`}>
              Just looking?{" "}
              <Link href="/book" className={link}>
                See the available times
              </Link>
            </p>
          </div>
          <ProductPreview />
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <p className={eyebrow}>How it works</p>
        <h2 id="how-it-works" className="mt-2 text-3xl font-semibold tracking-tight">
          From open times to booked in three steps
        </h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className={card}>
              <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-brand-soft font-semibold text-brand-ink">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold">{step.title}</h3>
              <p className={`mt-2 text-sm ${mutedText}`}>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="What you get" className="border-y border-line bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 lg:py-20">
          <div>
            <p className={eyebrow}>For your customers</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Booking without the back-and-forth</h2>
            <CheckList items={forCustomers} />
          </div>
          <div>
            <p className={eyebrow}>For you</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Your week, at a glance</h2>
            <CheckList items={forBusiness} />
          </div>
        </div>
      </section>

      <section aria-labelledby="built-to-hold-up" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <p className={eyebrow}>Under the hood</p>
        <h2 id="built-to-hold-up" className="mt-2 text-3xl font-semibold tracking-tight">
          Built to hold up
        </h2>
        <p className={`mt-3 max-w-2xl ${mutedText}`}>
          The parts that matter when real people rely on it: data that stays
          correct, access that is checked properly, and a site everyone can use.
        </p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => (
            <li key={item.title} className={card}>
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                {item.icon}
              </span>
              <h3 className="mt-4 font-semibold">{item.title}</h3>
              <p className={`mt-2 text-sm ${mutedText}`}>{item.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="try-it" className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl bg-brand px-6 py-12 text-on-brand sm:px-12">
          <h2 id="try-it" className="text-3xl font-semibold tracking-tight">See it for yourself</h2>
          <p className="mt-3 max-w-xl opacity-90">
            Book a time as a customer, or open the admin side and add services,
            times and see the week calendar.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/book" className="inline-flex items-center rounded-xl bg-on-brand px-5 py-3 font-semibold text-brand transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-brand focus-visible:ring-offset-2 focus-visible:ring-offset-brand">
              See available times
            </Link>
            <Link href="/sign-in" className="inline-flex items-center rounded-xl border border-on-brand/40 px-5 py-3 font-semibold transition-colors hover:bg-on-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-brand focus-visible:ring-offset-2 focus-visible:ring-offset-brand">
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
