import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getSession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatDayHeading, formatTimeRange, formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { groupByDay } from "@/lib/calendar";
import { findFreeTimes } from "@/lib/free-times";
import { button, buttonDanger, card, link, meta, mutedText } from "@/lib/ui";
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
      <h2 id="my-bookings" className="text-lg font-semibold">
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

async function BookingSections() {
  await connection();
  const session = await getSession();

  const [services, timeSlots] = await Promise.all([
    prisma.service.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    findFreeTimes(),
  ]);

  return (
    <div className="grid gap-12 lg:grid-cols-[17rem_1fr] lg:gap-16">
      {services.length > 0 && (
        <section aria-labelledby="our-services">
          <h2 id="our-services" className="text-lg font-semibold">
            Services
          </h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {services.map((service) => {
              const count = timeSlots.filter((slot) => slot.serviceId === service.id).length;
              return (
                <li key={service.id} className="py-4">
                  <h3 className="font-semibold">{service.name}</h3>
                  <p className={meta}>
                    {formatDuration(service.durationMinutes)},{" "}
                    {count === 0 ?
                      "no free times right now"
                    : `${count} free ${count === 1 ? "time" : "times"}`}
                  </p>
                  {service.description && <p className={`mt-1.5 text-sm ${mutedText}`}>{service.description}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="available-times" id="times" className="scroll-mt-8">
        <h2 id="available-times" className="text-lg font-semibold">
          Free times
        </h2>
        <p className={`mt-1 ${mutedText}`}>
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
          <p className={`mt-6 ${mutedText}`}>There are no free times right now.</p>
        : <div className="mt-6 space-y-8">
            {groupByDay(timeSlots).map((slots) => {
              const heading = formatDayHeading(slots[0].startsAt);
              return (
                <div key={heading}>
                  <h3 className="border-b-2 border-ink pb-2 font-semibold">{heading}</h3>
                  <ul className="divide-y divide-line">
                    {slots.map((slot) => {
                      const time = formatTimeSlot(slot.startsAt, slot.endsAt);
                      return (
                        <li key={slot.id} className="flex items-center gap-4 py-3">
                          <p className="w-28 shrink-0 font-semibold tabular-nums">
                            {formatTimeRange(slot.startsAt, slot.endsAt)}
                          </p>
                          <p className="min-w-0 flex-1">
                            <span className="block truncate">{slot.service.name}</span>
                            <span className={`block ${meta}`}>{formatDuration(slot.service.durationMinutes)}</span>
                          </p>
                          {session ?
                            <Link
                              href={`/book/${slot.id}`}
                              aria-label={`Book ${slot.service.name} ${time}`}
                              className={`${button("primary", "sm")} shrink-0`}>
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
    </div>
  );
}

// Shown after a booking, when the booking page sends the customer back here
async function BookedMessage({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  const { booked } = await searchParams;
  if (booked !== "1") return null;

  return (
    <p role="status" className="rounded-lg border border-success/30 bg-success-soft px-5 py-4 font-medium text-success">
      Your booking is confirmed. You can see it under Your bookings.
    </p>
  );
}

export default function BookPage({ searchParams }: PageProps<"/book">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="text-4xl font-bold tracking-[-0.03em] sm:text-5xl">Book a time</h1>
      <p className={`mt-3 max-w-[52ch] text-lg ${mutedText}`}>
        Pick a free time below. It&apos;s confirmed straight away, and you can cancel it here whenever you like.
      </p>
      <div className="mt-10 space-y-12">
        <Suspense fallback={<p className={mutedText}>Loading times...</p>}>
          <BookedMessage searchParams={searchParams} />
          <MyBookings />
          <BookingSections />
        </Suspense>
      </div>
    </main>
  );
}
