import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getSession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatDayHeading, formatTimeRange, formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { stockholmDay } from "@/lib/calendar";
import {
  badge,
  buttonDanger,
  buttonPrimary,
  card,
  eyebrow,
  link,
  mutedText,
} from "@/lib/ui";
import { cancelBooking } from "../booking-actions";

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 10.5 3.2 3.2L15 7" />
    </svg>
  );
}

function Hero() {
  return (
    <section className="border-b border-line bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:py-20">
        <div>
          <p className={eyebrow}>Online booking</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Book a time that suits you
          </h1>
          <p className={`mt-4 max-w-xl text-lg text-pretty ${mutedText}`}>
            Pick a service and a time below. You get a confirmation straight
            away, and you can cancel whenever you like.
          </p>
          <a href="#times" className={`${buttonPrimary} mt-8 px-5 py-3 text-base`}>
            See available times
          </a>
        </div>
        <ul className="grid gap-3 rounded-2xl border border-line bg-bg p-6 text-sm">
          {[
            ["Confirmed instantly", "Your time is yours the moment you book it."],
            ["Cancel at any time", "Plans change. Cancel in one click from this page."],
            ["Leave a message", "Tell us what you want to talk about before we meet."],
          ].map(([title, text]) => (
            <li key={title} className="flex gap-3">
              <CheckIcon />
              <div>
                <p className="font-semibold">{title}</p>
                <p className={mutedText}>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

async function MyBookings() {
  // The list depends on the current time, so it is rendered on every request
  await connection();
  const session = await getSession();
  if (!session) return null;

  const bookings = await prisma.booking.findMany({
    where: {
      userId: session.user.id,
      timeSlot: { startsAt: { gte: new Date() } },
    },
    include: { timeSlot: { include: { service: true } } },
    orderBy: { timeSlot: { startsAt: "asc" } },
  });

  return (
    <section aria-labelledby="my-bookings" className={card}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="my-bookings" className="text-lg font-semibold">
          Your bookings
        </h2>
        {bookings.length > 0 && (
          <span className={badge}>
            {bookings.length} upcoming
          </span>
        )}
      </div>
      {bookings.length === 0 ?
        <p className={mutedText}>You have no upcoming bookings.</p>
      : <ul className="divide-y divide-line">
          {bookings.map((booking) => {
            const { service } = booking.timeSlot;
            const time = formatTimeSlot(booking.timeSlot.startsAt, booking.timeSlot.endsAt);
            return (
              <li key={booking.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex min-w-0 gap-4">
                  <span aria-hidden="true" className="mt-1 size-2.5 shrink-0 rounded-full bg-brand" />
                  <div className="min-w-0">
                    <p className="font-medium">{service.name}</p>
                    <p className={`text-sm ${mutedText}`}>{time}</p>
                    {booking.note && (
                      <p className={`mt-1 text-sm ${mutedText}`}>Your message: {booking.note}</p>
                    )}
                  </div>
                </div>
                <form action={cancelBooking}>
                  <input type="hidden" name="id" value={booking.id} />
                  <button
                    type="submit"
                    aria-label={`Cancel ${service.name} ${time}`}
                    className={buttonDanger}>
                    Cancel
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      }
    </section>
  );
}

async function BookingSections() {
  await connection();
  const session = await getSession();

  // Upcoming times that nobody has booked yet, for services that are offered
  const [services, timeSlots] = await Promise.all([
    prisma.service.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.timeSlot.findMany({
      where: {
        startsAt: { gte: new Date() },
        booking: { is: null },
        service: { isActive: true },
      },
      include: { service: true },
      orderBy: { startsAt: "asc" },
    }),
  ]);

  // The times grouped by the day they are on, in Stockholm
  const days = new Map<string, typeof timeSlots>();
  for (const slot of timeSlots) {
    const day = stockholmDay(slot.startsAt);
    days.set(day, [...(days.get(day) ?? []), slot]);
  }

  return (
    <>
      {services.length > 0 && (
        <section aria-labelledby="our-services">
          <h2 id="our-services" className="text-xl font-semibold tracking-tight">
            Our services
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const count = timeSlots.filter((slot) => slot.serviceId === service.id).length;
              return (
                <li key={service.id} className={`${card} flex flex-col`}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{service.name}</h3>
                    <span className={badge}>{formatDuration(service.durationMinutes)}</span>
                  </div>
                  {service.description && (
                    <p className={`mt-2 text-sm ${mutedText}`}>{service.description}</p>
                  )}
                  <p className="mt-auto pt-4 text-sm font-medium text-brand-ink">
                    {count === 0 ?
                      "No free times right now"
                    : `${count} free ${count === 1 ? "time" : "times"}`}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="available-times" id="times" className="scroll-mt-24">
        <h2 id="available-times" className="text-xl font-semibold tracking-tight">
          Available times
        </h2>
        <p className={`mt-1 text-sm ${mutedText}`}>
          All times are in Swedish time.
          {!session && (
            <>
              {" "}
              <Link href="/sign-in" className={link}>
                Sign in
              </Link>{" "}
              to book one.
            </>
          )}
        </p>

        {timeSlots.length === 0 ?
          <p className={`${card} mt-4 ${mutedText}`}>There are no available times right now.</p>
        : <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface px-5 shadow-sm">
            {[...days.values()].map((slots) => {
              const heading = formatDayHeading(slots[0].startsAt);
              return (
                // On wide screens the day sits on the left with its times beside it
                <div key={heading} className="py-5 md:grid md:grid-cols-[11rem_1fr] md:gap-6">
                  <h3 className="text-sm font-semibold md:pt-3">{heading}</h3>
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2 md:mt-0 lg:grid-cols-3">
                    {slots.map((slot) => {
                      const time = formatTimeSlot(slot.startsAt, slot.endsAt);
                      return (
                        <li
                          key={slot.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg p-3.5 transition-colors hover:border-brand/50">
                          <div className="min-w-0">
                            <p className="font-semibold tabular-nums">
                              {formatTimeRange(slot.startsAt, slot.endsAt)}
                            </p>
                            <p className={`truncate text-sm ${mutedText}`}>
                              {slot.service.name} · {formatDuration(slot.service.durationMinutes)}
                            </p>
                          </div>
                          {session ?
                            <Link
                              href={`/book/${slot.id}`}
                              aria-label={`Book ${slot.service.name} ${time}`}
                              className={`${buttonPrimary} shrink-0 px-3.5 py-2`}>
                              Book
                            </Link>
                          : <Link href="/sign-in" className={`shrink-0 text-sm ${link}`}>
                              Sign in to book
                            </Link>
                          }
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        }
      </section>
    </>
  );
}

// Shown after a booking, when the booking page sends the customer back here
async function BookedMessage({
  searchParams,
}: {
  searchParams: PageProps<"/book">["searchParams"];
}) {
  const { booked } = await searchParams;
  if (booked !== "1") return null;

  return (
    <p
      role="status"
      className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success-soft px-5 py-4 font-medium text-success">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m5 10.5 3.2 3.2L15 7" />
      </svg>
      Your booking is confirmed. See you then!
    </p>
  );
}

export default function BookPage({ searchParams }: PageProps<"/book">) {
  return (
    <main>
      <Hero />
      <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-12 sm:px-6">
        <Suspense fallback={<p className={mutedText}>Loading times...</p>}>
          <BookedMessage searchParams={searchParams} />
          <MyBookings />
          <BookingSections />
        </Suspense>
      </div>
    </main>
  );
}
