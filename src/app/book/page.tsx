import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatTime, formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { addDays, startOfWeek, stockholmDay, weekDays, weekFromParam, weekNumber } from "@/lib/calendar";
import { findFreeTimes } from "@/lib/free-times";
import { TIME_ZONE } from "@/lib/time-zone";
import { buttonDanger, buttonGhost, card, focusRing, link, mutedText, stagger } from "@/lib/ui";
import { cancelBooking } from "../booking-actions";

export const metadata: Metadata = { title: "Book a time" };

const monthLabel = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, month: "short" });
const dayNumber = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric" });

async function MyBookings() {
  // The list depends on the current time, so it is rendered on every request
  await connection();
  const session = await getSession();
  if (!session) return null;

  const [bookings, cancelledTimes] = await Promise.all([
    prisma.booking.findMany({
      where: {
        userId: session.user.id,
        timeSlot: { startsAt: { gte: new Date() } },
      },
      include: { timeSlot: { include: { service: true } } },
      orderBy: { timeSlot: { startsAt: "asc" } },
    }),
    // Shown until the time would have started
    prisma.cancelledTime.findMany({
      where: { userId: session.user.id, startsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
    }),
  ]);

  return (
    <section aria-labelledby="my-bookings" className={card}>
      <h2 id="my-bookings" className="font-serif text-2xl">
        Your bookings
      </h2>
      {cancelledTimes.length > 0 && (
        <ul className="mt-3 space-y-2">
          {cancelledTimes.map((cancelled) => (
            <li key={cancelled.id} className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-ink">
              <p className="font-semibold">Cancelled by us: {cancelled.serviceName}</p>
              <p className="tabular-nums">{formatTimeSlot(cancelled.startsAt, cancelled.endsAt)}</p>
              {cancelled.message && <p className="mt-1">{cancelled.message}</p>}
              <p className="mt-1 text-sm">If you added it to your calendar, remove it there too.</p>
            </li>
          ))}
        </ul>
      )}
      {bookings.length === 0 ?
        <p className={`mt-2 ${mutedText}`}>You have no upcoming bookings.</p>
      : <ul className="mt-3 divide-y divide-line">
          {bookings.map((booking) => {
            const { service, startsAt, endsAt } = booking.timeSlot;
            const time = formatTimeSlot(startsAt, endsAt);
            return (
              <li key={booking.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  {/* A small calendar leaf, the way booking confirmations show a date */}
                  <span
                    aria-hidden="true"
                    className="grid w-12 shrink-0 overflow-hidden rounded-md border border-line text-center leading-none">
                    <span className="bg-brand py-1 text-[0.65rem] font-semibold uppercase text-on-brand">
                      {monthLabel.format(startsAt)}
                    </span>
                    <span className="py-1.5 font-serif text-xl">{dayNumber.format(startsAt)}</span>
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold tabular-nums">{time}</p>
                    <p className={mutedText}>{service.name}</p>
                    {booking.note && <p className={`mt-1 text-sm ${mutedText}`}>Your message: {booking.note}</p>}
                  </div>
                </div>
                {/* On phones the actions go under the booking, lined up with its text */}
                <div className="flex shrink-0 flex-wrap gap-2 max-sm:ml-16 sm:justify-end">
                  {/* A plain link: the browser downloads the .ics file */}
                  <a
                    href={`/book/calendar/${booking.id}`}
                    download
                    aria-label={`Add to calendar: ${service.name} ${time}`}
                    className={buttonGhost}>
                    Add to calendar
                  </a>
                  <form action={cancelBooking}>
                    <input type="hidden" name="id" value={booking.id} />
                    <button type="submit" aria-label={`Cancel ${service.name} ${time}`} className={buttonDanger}>
                      Cancel
                    </button>
                  </form>
                </div>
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
const utc = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
const weekdayLabel = utc({ weekday: "short" });
const dayOfMonth = utc({ day: "numeric" });
const fullDayLabel = utc({ weekday: "long", day: "numeric", month: "long" });
const rangeLabel = utc({ day: "numeric", month: "short" });

// The choices live in the address, so every step is a plain link that
// works without JavaScript and can be shared or reloaded
function bookHref(params: { service?: number; week?: string; day?: string }) {
  const query = new URLSearchParams();
  if (params.service) query.set("service", String(params.service));
  if (params.week) query.set("week", params.week);
  if (params.day) query.set("day", params.day);
  const search = query.toString();
  return `/book${search ? `?${search}` : ""}#times`;
}

function StepNumber({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-7 shrink-0 place-items-center rounded-full bg-brand font-sans text-sm font-semibold text-on-brand">
      {n}
    </span>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

async function BookingSections({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  await connection();
  const session = await getSession();

  const [services, allTimes, params] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    findFreeTimes(),
    searchParams,
  ]);

  const service = services.find((s) => s.id === Number(params.service));
  const timeSlots = service ? allTimes.filter((slot) => slot.serviceId === service.id) : allTimes;

  // Without a chosen week, open on the week of the next free time, so the
  // first thing a customer sees is something they can book
  const today = stockholmDay(new Date());
  const thisWeek = startOfWeek(today);
  const monday =
    params.week ? weekFromParam(params.week, today)
    : timeSlots.length > 0 ? startOfWeek(stockholmDay(timeSlots[0].startsAt))
    : thisWeek;
  const days = weekDays(monday);
  const timesByDay = days.map((day) => timeSlots.filter((slot) => stockholmDay(slot.startsAt) === day));
  const hasLater = timeSlots.some((slot) => stockholmDay(slot.startsAt) > days[6]);
  const selectedDay =
    typeof params.day === "string" && days.includes(params.day) ?
      params.day
    : days.find((_, i) => timesByDay[i].length > 0);
  const dayTimes = selectedDay ? timesByDay[days.indexOf(selectedDay)] : [];

  const weekLink = `rounded-md border border-line-strong bg-surface p-2 text-ink transition-colors hover:border-ink ${focusRing}`;

  return (
    <div className="grid gap-10 lg:grid-cols-[20rem_1fr] lg:gap-12">
      <section aria-labelledby="choose-service">
        <h2 id="choose-service" className="flex items-center gap-3 font-serif text-2xl">
          <StepNumber n={1} />
          Choose a service
        </h2>
        <ul className="mt-5 space-y-2">
          {[undefined, ...services].map((option, i) => {
            const selected = option?.id === service?.id;
            const count = option ? allTimes.filter((slot) => slot.serviceId === option.id).length : allTimes.length;
            return (
              <li key={option?.id ?? "any"} style={stagger(i)} className="rise">
                <Link
                  href={bookHref({ service: option?.id })}
                  aria-current={selected ? "true" : undefined}
                  className={`block rounded-lg border px-4 py-3 transition-[border-color,background-color,box-shadow] duration-200 ${
                    selected ?
                      "border-brand bg-brand-soft shadow-[inset_3px_0_0_var(--brand)]"
                    : "border-line bg-surface hover:border-line-strong"
                  } ${focusRing}`}>
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold">{option?.name ?? "Any service"}</span>
                    {option && (
                      <span className="shrink-0 text-sm tabular-nums text-muted">
                        {formatDuration(option.durationMinutes)}
                      </span>
                    )}
                  </span>
                  {option?.description && <span className={`mt-1 block text-sm max-sm:hidden ${mutedText}`}>{option.description}</span>}
                  <span className={`mt-1 block text-sm ${count === 0 ? mutedText : "text-brand-ink"}`}>
                    {count === 0 ? "No free times right now" : `${count} free ${count === 1 ? "time" : "times"}`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="available-times" id="times" className="scroll-mt-8">
        <h2 id="available-times" className="flex items-center gap-3 font-serif text-2xl">
          <StepNumber n={2} />
          Free times
        </h2>
        <p className={`mt-2 ${mutedText}`}>
          {service ? `${service.name}, ${formatDuration(service.durationMinutes)}. ` : ""}All times are in Swedish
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

        <div className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">
              Week {weekNumber(monday)}{" "}
              <span className={`font-normal ${mutedText}`}>{rangeLabel.formatRange(noon(monday), noon(days[6]))}</span>
            </p>
            <div role="group" aria-label="Weeks" className="flex gap-2">
              {monday > thisWeek && (
                <Link
                  href={bookHref({ service: service?.id, week: addDays(monday, -7) })}
                  aria-label="Previous week"
                  className={weekLink}>
                  <Chevron d="m12 5-5 5 5 5" />
                </Link>
              )}
              {(hasLater || monday < thisWeek) && (
                <Link
                  href={bookHref({ service: service?.id, week: addDays(monday, 7) })}
                  aria-label="Next week"
                  className={weekLink}>
                  <Chevron d="m8 5 5 5-5 5" />
                </Link>
              )}
            </div>
          </div>

          {/* One button per day, like the date strip in a booking app. Days
              without free times are shown but can't be picked. */}
          <div role="group" aria-label="Days" className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
            {days.map((day, i) => {
              const count = timesByDay[i].length;
              const selected = day === selectedDay;
              const face = (
                <>
                  <span className="block text-xs font-medium uppercase">{weekdayLabel.format(noon(day))}</span>
                  <span className="mt-0.5 block font-serif text-xl leading-tight sm:text-2xl">
                    {dayOfMonth.format(noon(day))}
                  </span>
                  {/* Up to four dots hint at how many times the day has */}
                  <span aria-hidden="true" className="mt-1 flex h-1.5 justify-center gap-0.5">
                    {Array.from({ length: Math.min(count, 4) }, (_, dot) => (
                      <span key={dot} className={`size-1 rounded-full ${selected ? "bg-on-brand" : "bg-brand"}`} />
                    ))}
                  </span>
                </>
              );
              const base = "rounded-lg px-1 py-2 text-center tabular-nums";
              return count === 0 ?
                  <span key={day} className={`${base} text-muted`}>
                    <span className="sr-only">{fullDayLabel.format(noon(day))}, no free times</span>
                    <span aria-hidden="true">{face}</span>
                  </span>
                : <Link
                    key={day}
                    href={bookHref({ service: service?.id, week: monday, day })}
                    aria-current={selected ? "date" : undefined}
                    className={`${base} transition-[background-color,color] duration-200 ${
                      selected ? "bg-brand text-on-brand" : "bg-brand-soft text-ink hover:bg-surface-2"
                    } ${focusRing}`}>
                    <span className="sr-only">
                      {fullDayLabel.format(noon(day))}
                      {day === today ? ", today" : ""}, {count} free {count === 1 ? "time" : "times"}
                    </span>
                    <span aria-hidden="true">{face}</span>
                  </Link>;
            })}
          </div>

          <div className="mt-5 border-t border-line pt-5">
            {timeSlots.length === 0 ?
              <p className={mutedText}>There are no free times right now.</p>
            : !selectedDay ?
              <p className={mutedText}>No free times this week.</p>
            : <>
                <h3 className="font-semibold">{fullDayLabel.format(noon(selectedDay))}</h3>
                <ul key={selectedDay} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {dayTimes.map((slot, i) => (
                    <li key={slot.id} style={stagger(i)} className="rise">
                      <Link
                        href={session ? `/book/${slot.id}` : `/sign-in?time=${slot.id}`}
                        className={`group block rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 transition-[background-color,border-color,color,translate] duration-200 hover:-translate-y-0.5 hover:border-brand hover:bg-brand hover:text-on-brand ${focusRing}`}>
                        {/* The hidden words make the name read "Book 09:00–09:45
                            CV review, Monday 7 December" for screen readers */}
                        <span className="sr-only">{session ? "Book" : "Sign in to book"} </span>
                        <span className="block text-lg font-semibold tabular-nums">
                          {formatTime(slot.startsAt)}
                          <span className="sr-only">–{formatTime(slot.endsAt)}</span>
                        </span>{" "}
                        <span className="block truncate text-sm text-muted group-hover:text-on-brand">
                          {slot.service.name}
                          <span aria-hidden="true">, {formatDuration(slot.service.durationMinutes)}</span>
                        </span>
                        <span className="sr-only">, {fullDayLabel.format(noon(selectedDay))}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            }
          </div>
        </div>

        <p className={`mt-4 flex items-center gap-3 text-sm ${mutedText}`}>
          <StepNumber n={3} />
          Pick a time to confirm it. You can leave a message, and cancel later from this page.
        </p>
      </section>
    </div>
  );
}

// Shown after a booking, when the booking page sends the customer back here
async function BookedMessage({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  const { data: id } = z.int32().safeParse(Number((await searchParams).booked));
  const session = await getSession();
  if (!session || !id) return null;

  // Looked up, so the message goes away when the booking is cancelled
  const booking = await prisma.booking.findFirst({ where: { id, userId: session.user.id } });
  if (!booking) return null;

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
        Choose a service, then a day and a time. It&apos;s confirmed straight away.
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
