import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { DemoButtons } from "@/components/DemoButtons";
import { LogoMark } from "@/components/Logo";
import { NextFreeTimes, NextFreeTimesFallback } from "@/components/NextFreeTimes";
import { isDemoMode } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { formatDuration } from "@/lib/services";
import { button, link, mutedText, stagger } from "@/lib/ui";

export const metadata: Metadata = {
  title: { absolute: "Bookwell – an appointment book your customers can write in" },
  description:
    "Customers book a time in seconds and can cancel whenever they like. You stay in control of services, times and every booking.",
};

function CallToAction() {
  // On the live demo visitors sign in with one click; elsewhere they sign up
  return isDemoMode() ?
      <DemoButtons />
    : <div className="flex flex-wrap gap-3">
        <Link href="/book" className={button("primary", "lg")}>
          Book a time
        </Link>
        <Link href="/sign-up" className={button("secondary", "lg")}>
          Create account
        </Link>
      </div>;
}

// What the business offers, set like the price list at the front of the
// book: name, a dotted leader, and the length
async function Services() {
  await connection();
  const services = await prisma.service.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
  if (services.length === 0) return null;

  return (
    <section aria-labelledby="services" style={stagger(2)} className="rise mt-10">
      <h2 id="services" className="text-xs font-semibold tracking-[0.14em] uppercase text-brand-ink">
        On offer
      </h2>
      <ul className="mt-3 space-y-2.5">
        {services.map((service) => (
          <li key={service.id} data-offer={service.id} className="offer flex items-baseline gap-2">
            <span className="font-medium">{service.name}</span>
            <span aria-hidden="true" className="mb-1 flex-1 border-b-2 border-dotted border-line-strong" />
            <span className={`text-sm tabular-nums ${mutedText}`}>{formatDuration(service.durationMinutes)}</span>
          </li>
        ))}
      </ul>
      {/* Pointing at a service fades the free times of every other service. One
          string: React's server rendering leaves <style> empty if it gets several. */}
      <style>
        {`${services
          .map((s) => `.book:has([data-offer="${s.id}"]:hover) .time-row:not([data-service="${s.id}"])`)
          .join(",")}{opacity:.3}`}
      </style>
    </section>
  );
}

// The start page is an open appointment book. The left page says what
// Bookwell is and what the demo business offers; the right page has the
// real next free times. The ribbon from the logo keeps the place.
export default function LandingPage() {
  return (
    <main className="w-full px-4 pt-6 pb-10 sm:px-8 lg:px-12 lg:pt-10">
      <div className="book relative grid rounded-md border border-line bg-surface shadow-[0_30px_60px_-36px_rgb(43_16_41/0.45)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="page-left p-7 sm:p-10 lg:p-12">
          <p className="rise text-xs font-semibold tracking-[0.14em] uppercase text-brand-ink">Bookwell</p>
          <h1 className="ink-title mt-4 max-w-[17ch] font-serif text-4xl leading-[1.1] text-balance sm:text-5xl">
            An appointment book your customers can write in
          </h1>
          <p style={stagger(1)} className={`rise mt-5 max-w-[44ch] text-pretty ${mutedText}`}>
            Customers pick a free time and book it in seconds, and can cancel whenever they like. You
            decide which services and times there are. This one belongs to a career coach.
          </p>

          {/* Room for the demo's four services, so the page doesn't jump */}
          <Suspense fallback={<div aria-hidden="true" className="mt-10 h-[154px]" />}>
            <Services />
          </Suspense>

          <div style={stagger(3)} className="rise mt-10">
            <CallToAction />
          </div>
        </div>

        <div className="page-right relative border-t border-line p-7 sm:p-10 lg:border-t-0 lg:border-l lg:p-12">
          {/* The ribbon hangs from the top edge of the book over this page */}
          <LogoMark className="ribbon absolute -top-2 right-8 h-20 w-7 sm:right-12" />
          <Suspense fallback={<NextFreeTimesFallback />}>
            <NextFreeTimes />
          </Suspense>
        </div>
      </div>

      <p className={`mt-6 max-w-[70ch] text-sm ${mutedText}`}>
        Built with Next.js and PostgreSQL. The database itself refuses a double booking, even when two
        customers confirm the same time at once.{" "}
        <Link href="https://github.com/alexanderjonasson/Bookwell" className={link}>
          How it&apos;s built
        </Link>
      </p>
    </main>
  );
}
