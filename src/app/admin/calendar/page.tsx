import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/dal";
import { canSeeCustomer } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import {
  addDays,
  minutesIntoDay,
  stockholmDay,
  visibleHours,
  weekDays,
  weekFromParam,
  weekNumber,
  weekRange,
} from "@/lib/calendar";
import { TIME_ZONE } from "@/lib/time-zone";
import { buttonSecondary, card, mutedText } from "@/lib/ui";

// One hour in the calendar is this tall on wide screens
const HOUR_PX = 72;

// Days are "YYYY-MM-DD" strings; noon UTC is the same calendar day everywhere
const dayLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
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
  year: "numeric",
});
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

const noon = (day: string) => new Date(`${day}T12:00:00Z`);

export const metadata: Metadata = { title: "Calendar" };

type Props = { searchParams: Promise<{ week?: string | string[] }> };

async function CalendarContent({ searchParams }: Props) {
  await connection();
  const session = await requireAdmin();

  const today = stockholmDay(new Date());
  const monday = weekFromParam((await searchParams).week, today);
  const days = weekDays(monday);
  const { from, to } = weekRange(monday);

  const times = await prisma.timeSlot.findMany({
    where: { startsAt: { gte: from, lt: to } },
    include: {
      service: { select: { name: true, isActive: true } },
      booking: { include: { user: { select: { name: true, email: true } } } },
    },
    orderBy: { startsAt: "asc" },
  });

  const { first, last } = visibleHours(times);
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const now = new Date();
  const booked = times.filter((time) => time.booking).length;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">
            Week {weekNumber(monday)}{" "}
            <span className={`font-normal ${mutedText}`}>{rangeLabel.formatRange(noon(monday), noon(days[6]))}</span>
          </h2>
          <p className={mutedText}>
            {times.length === 0 ?
              "No times this week."
            : `${booked} of ${times.length} times booked.`}
          </p>
        </div>
        <nav aria-label="Weeks" className="flex flex-wrap gap-2">
          <Link href={`/admin/calendar?week=${addDays(monday, -7)}`} className={buttonSecondary}>
            {/* "week" is only hidden visually on phones, so the three links fit on one line */}
            <span aria-hidden="true">←&nbsp;</span>Previous<span className="max-sm:sr-only"> week</span>
          </Link>
          <Link
            href="/admin/calendar"
            aria-current={monday === weekFromParam(undefined, today) ? "page" : undefined}
            className={buttonSecondary}>
            This week
          </Link>
          <Link href={`/admin/calendar?week=${addDays(monday, 7)}`} className={buttonSecondary}>
            Next<span className="max-sm:sr-only"> week</span><span aria-hidden="true">&nbsp;→</span>
          </Link>
        </nav>
      </div>

      <div className={`${card} p-4 md:grid md:grid-cols-[3rem_repeat(7,minmax(0,1fr))] md:gap-x-1`}>
        {/* Hour labels, only on wide screens where times have a position */}
        <div aria-hidden="true" className="hidden md:block">
          <div className="h-12" />
          <div className="relative" style={{ height: hours.length * HOUR_PX }}>
            {hours.map((hour, i) => (
              <span
                key={hour}
                className={`absolute -translate-y-1/2 text-xs ${mutedText}`}
                style={{ top: i * HOUR_PX }}>
                {String(hour).padStart(2, "0")}:00
              </span>
            ))}
          </div>
        </div>

        {days.map((day) => {
          const dayTimes = times.filter((time) => stockholmDay(time.startsAt) === day);
          const isToday = day === today;
          const headingId = `day-${day}`;
          return (
            <section
              key={day}
              aria-labelledby={headingId}
              className="border-b border-line py-3 last:border-b-0 md:border-b-0 md:py-0">
              <h3
                id={headingId}
                aria-current={isToday ? "date" : undefined}
                className={`mb-2 flex h-10 items-center rounded-lg px-2 text-sm font-semibold md:justify-center ${
                  isToday ? "bg-brand text-on-brand" : ""
                }`}>
                <span aria-hidden="true">{dayLabel.format(noon(day))}</span>
                <span className="sr-only">{fullDayLabel.format(noon(day))}</span>
              </h3>

              {dayTimes.length === 0 && (
                <p className={`px-2 text-sm md:sr-only ${mutedText}`}>No times</p>
              )}

              {/* On wide screens each time is placed by its start and length,
                  over a line for every hour; on phones it is a plain list */}
              <ol
                className="space-y-2 md:relative md:h-[var(--day-height)] md:space-y-0 md:bg-[repeating-linear-gradient(to_bottom,var(--line)_0,var(--line)_1px,transparent_1px,transparent_var(--hour))]"
                style={{
                  ["--hour" as string]: `${HOUR_PX}px`,
                  ["--day-height" as string]: `${hours.length * HOUR_PX}px`,
                }}>
                {dayTimes.map((time) => {
                  const start = minutesIntoDay(time.startsAt);
                  const sameDay = stockholmDay(time.endsAt) === day;
                  const end = sameDay ? minutesIntoDay(time.endsAt) : 24 * 60;
                  const top = ((start - first * 60) / 60) * HOUR_PX;
                  const height = Math.max(((end - start) / 60) * HOUR_PX, 24);
                  const isPast = time.endsAt <= now;
                  const customer =
                    time.booking && (canSeeCustomer(session.user.email, time.booking.user.email) ? time.booking.user.name : "a visitor");
                  const range = `${clock.format(time.startsAt)}–${clock.format(time.endsAt)}`;

                  return (
                    <li
                      key={time.id}
                      className={`overflow-hidden rounded-md border px-2 py-1 text-xs leading-tight md:absolute md:inset-x-0 md:top-[var(--top)] md:h-[var(--height)] ${
                        time.booking ?
                          "border-brand bg-brand text-on-brand"
                        : "border-dashed border-brand/60 bg-brand-soft text-brand-ink"
                      } ${isPast ? "opacity-60" : ""}`}
                      // The columns are narrow, so the full text is also a tooltip
                      title={`${range} ${time.service.name}: ${
                        customer ? `booked by ${customer}` : "available"
                      }`}
                      style={{ ["--top" as string]: `${top}px`, ["--height" as string]: `${height}px` }}>
                      {/* Time and service share a line, so a 30-minute time
                          still has room to say who booked it */}
                      <p className="truncate">
                        <span className="font-semibold">{range}</span> {time.service.name}
                        {!time.service.isActive && " (removed)"}
                      </p>
                      <p className="truncate">
                        {customer ? `Booked by ${customer}` : "Available"}
                        {isPast && <span className="sr-only"> (past)</span>}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </>
  );
}

export default function CalendarPage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-4xl">Admin</h1>
      <AdminNav current="/admin/calendar" />
      <Suspense fallback={<p className={`mt-2 ${mutedText}`}>Loading...</p>}>
        <CalendarContent {...props} />
      </Suspense>
    </main>
  );
}
