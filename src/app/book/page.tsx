import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getSession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatTimeRange, formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { addDays, startOfWeek, stockholmDay, weekDays, weekFromParam, weekNumber } from "@/lib/calendar";
import { findFreeTimes } from "@/lib/free-times";
import { button, buttonDanger, card, focusRing, link, meta, mutedText, stagger } from "@/lib/ui";
import { cancelBooking } from "../booking-actions";

export const metadata: Metadata = { title: "Book a time" };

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
      <h2 id="my-bookings" className="font-serif text-2xl">
        Your bookings
      </h2>
      {bookings.length === 0 ?
        <p className={`mt-2 ${mutedText}`}>You have no upcoming bookings.</p>
      : <ul className="mt-3 divide-y divide-line">
          {bookings.map((booking) => {
            const { service } = booking.timeSlot;
            const time = formatTimeSlot(booking.timeSlot.startsAt, booking.timeSlot.endsAt);
            return (
              <li key={booking.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="font-semibold tabular-nums">{time}</p>
                  <p className={mutedText}>{service.name}</p>
                  {booking.note && <p className={`mt-1 text-sm ${mutedText}`}>Your message: {booking.note}</p>}
                </div>
                <form action={cancelBooking}>
                  <input type="hidden" name="id" value={booking.id} />
                  <button type="submit" aria-label={`Cancel ${service.name} ${time}`} className={buttonDanger}>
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

// Days are "YYYY-MM-DD" strings; noon UTC is the same calendar day everywhere
const noon = (day: string) => new Date(`${day}T12:00:00Z`);
const weekdayLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
});
const dateLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const fullDayLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});
const rangeLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});

async function BookingSections({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  await connection();
  const session = await getSession();

  const [services, timeSlots, { week }] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    findFreeTimes(),
    searchParams,
  ]);

  // Without a chosen week, open on the week of the next free time, so the
  // first thing a customer sees is something they can book
  const today = stockholmDay(new Date());
  const thisWeek = startOfWeek(today);
  const monday =
    week ? weekFromParam(week, today)
    : timeSlots.length > 0 ? startOfWeek(stockholmDay(timeSlots[0].startsAt))
    : thisWeek;
  const days = weekDays(monday);
  const weekTimes = timeSlots.filter((slot) => days.includes(stockholmDay(slot.startsAt)));
  const hasLater = timeSlots.some((slot) => stockholmDay(slot.startsAt) > days[6]);

  return (
    <>
      <section aria-labelledby="available-times" id="times" className="scroll-mt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="available-times" className="font-serif text-3xl">
              Free times
            </h2>
            <p className={`mt-1 ${mutedText}`}>
              Week {weekNumber(monday)}, {rangeLabel.formatRange(noon(monday), noon(days[6]))}. All times are in Swedish
              time.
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
          </div>
          <div role="group" aria-label="Weeks" className="flex gap-2">
            {monday > thisWeek && (
              <Link href={`/book?week=${addDays(monday, -7)}#times`} className={button("secondary", "sm")}>
                Previous week
              </Link>
            )}
            {(hasLater || monday < thisWeek) && (
              <Link href={`/book?week=${addDays(monday, 7)}#times`} className={button("secondary", "sm")}>
                Next week
              </Link>
            )}
          </div>
        </div>

        {timeSlots.length === 0 ?
          <p className={`mt-6 ${mutedText}`}>There are no free times right now.</p>
        : weekTimes.length === 0 ?
          <p className={`mt-6 ${mutedText}`}>No free times this week.</p>
        : <div className="mt-6 grid border-t-2 border-ink md:grid-cols-7">
            {days.map((day, dayIndex) => {
              const dayTimes = weekTimes.filter((slot) => stockholmDay(slot.startsAt) === day);
              const isToday = day === today;
              return (
                <section
                  key={day}
                  aria-labelledby={`day-${day}`}
                  style={stagger(dayIndex)}
                  className={`rise border-b border-line py-3 md:border-b-0 md:border-l md:px-2 md:first:border-l-0 md:first:pl-0 ${
                    dayTimes.length === 0 ? "max-md:hidden" : ""
                  }`}>
                  <h3 id={`day-${day}`} className="flex items-baseline gap-2 md:block">
                    <span aria-hidden="true" className={`font-semibold ${isToday ? "text-brand-ink" : ""}`}>
                      {weekdayLabel.format(noon(day))}
                    </span>{" "}
                    <span aria-hidden="true" className={`text-sm ${mutedText}`}>
                      {isToday ? "Today" : dateLabel.format(noon(day))}
                    </span>
                    <span className="sr-only">{fullDayLabel.format(noon(day))}</span>
                  </h3>
                  {dayTimes.length === 0 ?
                    <p className="sr-only">No free times</p>
                  : <ul className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-1">
                      {dayTimes.map((slot) => {
                        return (
                          <li key={slot.id}>
                            <Link
                              href={session ? `/book/${slot.id}` : "/sign-in"}
                              className={`block rounded-md border border-brand/25 bg-brand-soft px-3 py-2 transition-[background-color,border-color,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-brand hover:bg-surface hover:shadow-[0_8px_20px_-12px_rgb(43_16_41/0.4)] ${focusRing}`}>
                              {/* The hidden words make the name read "Book 09:00–09:45
                                  Consultation, Monday 7 December" for screen readers */}
                              <span className="sr-only">{session ? "Book" : "Sign in to book"} </span>
                              <span className="block font-semibold text-brand-ink tabular-nums">
                                {formatTimeRange(slot.startsAt, slot.endsAt)}
                              </span>{" "}
                              <span className="block truncate text-sm">{slot.service.name}</span>
                              <span className="sr-only">, {fullDayLabel.format(noon(day))}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  }
                </section>
              );
            })}
          </div>
        }
      </section>

      {services.length > 0 && (
        <section aria-labelledby="our-services">
          <h2 id="our-services" className="font-serif text-3xl">
            Services
          </h2>
          <ul className="mt-4 grid gap-x-10 border-t-2 border-ink sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const count = timeSlots.filter((slot) => slot.serviceId === service.id).length;
              return (
                <li key={service.id} className="border-b border-line py-4">
                  <h3 className="font-semibold">{service.name}</h3>
                  <p className={meta}>
                    {formatDuration(service.durationMinutes)},{" "}
                    {count === 0 ? "no free times right now" : `${count} free ${count === 1 ? "time" : "times"}`}
                  </p>
                  {service.description && <p className={`mt-1.5 text-sm ${mutedText}`}>{service.description}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

// Shown after a booking, when the booking page sends the customer back here
async function BookedMessage({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  const { booked } = await searchParams;
  if (booked !== "1") return null;

  return (
    <p role="status" className="rise flex items-center gap-3 rounded-lg border border-success/30 bg-success-soft px-5 py-4 font-medium text-success">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="confirm-tick size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="m7.5 12.5 3 3 6-6.5" pathLength={1} />
      </svg>
      Your booking is confirmed. You can see it under Your bookings.
    </p>
  );
}

export default function BookPage({ searchParams }: PageProps<"/book">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="rise font-serif text-5xl sm:text-6xl">Book a time</h1>
      <p style={stagger(1)} className={`rise mt-3 max-w-[52ch] text-lg ${mutedText}`}>
        Pick a free time below. It&apos;s confirmed straight away, and you can cancel it here whenever you like.
      </p>
      <div className="mt-10 space-y-12">
        <Suspense fallback={<p className={mutedText}>Loading times...</p>}>
          <BookedMessage searchParams={searchParams} />
          <MyBookings />
          <BookingSections searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
