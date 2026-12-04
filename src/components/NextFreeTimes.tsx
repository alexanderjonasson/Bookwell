import Link from "next/link";
import { connection } from "next/server";
import { groupByDay } from "@/lib/calendar";
import { findFreeTimes } from "@/lib/free-times";
import { formatTimeRange, formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { TIME_ZONE } from "@/lib/time-zone";
import { focusRing, link, mutedText } from "@/lib/ui";

const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short" });
const date = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short" });

// The real next free times, laid out like a page in an appointment book.
// Each one links to its booking page (which asks visitors to sign in first).
export async function NextFreeTimes() {
  await connection();
  const days = groupByDay(await findFreeTimes(8)).slice(0, 3);

  return (
    <section aria-labelledby="next-free-times" className="rounded-lg border border-line bg-surface">
      <div className="flex items-baseline justify-between gap-4 border-b border-line px-5 py-4">
        <h2 id="next-free-times" className="font-semibold">
          Next free times
        </h2>
        <Link href="/book" className={`text-sm ${link}`}>
          All times
        </Link>
      </div>

      {days.length === 0 ?
        <p className={`px-5 py-8 ${mutedText}`}>No free times right now. New ones are added every week.</p>
      : days.map((times) => (
          <div key={times[0].id} className="grid grid-cols-[4.5rem_1fr] border-b border-line last:border-b-0 sm:grid-cols-[5.5rem_1fr]">
            <h3 className="px-4 py-3 sm:px-5">
              <span className="block font-semibold">{weekday.format(times[0].startsAt)}</span>
              <span className={`block text-sm ${mutedText}`}>{date.format(times[0].startsAt)}</span>
            </h3>
            {/* The margin line of the book */}
            <ul className="divide-y divide-line border-l-2 border-brand/50">
              {times.map((time) => (
                <li key={time.id}>
                  <Link
                    href={`/book/${time.id}`}
                    aria-label={`Book ${time.service.name} ${formatTimeSlot(time.startsAt, time.endsAt)}`}
                    className={`flex flex-wrap items-baseline gap-x-4 gap-y-0.5 px-4 py-3 transition-colors hover:bg-brand-soft ${focusRing}`}>
                    <span className="font-semibold tabular-nums">{formatTimeRange(time.startsAt, time.endsAt)}</span>
                    <span className="min-w-0 flex-1 truncate">{time.service.name}</span>
                    <span className={`text-sm tabular-nums ${mutedText}`}>{formatDuration(time.service.durationMinutes)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))
      }
    </section>
  );
}

// Same size as the real thing, so the page doesn't jump when it arrives
export function NextFreeTimesFallback() {
  return <div aria-hidden="true" className="h-[22rem] rounded-lg border border-line bg-surface" />;
}
