import Link from "next/link";
import { connection } from "next/server";
import { groupByDay } from "@/lib/calendar";
import { findFreeTimes } from "@/lib/free-times";
import { formatTimeRange, formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { TIME_ZONE } from "@/lib/time-zone";
import { focusRing, link, mutedText, stagger } from "@/lib/ui";

const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "long" });
const date = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short" });

const DAYS_SHOWN = 4;
const TIMES_PER_DAY = 3;

// The real next free times, one column per day, the way a customer would
// scan them. Each time links to its booking page (which asks visitors to
// sign in first).
export async function NextFreeTimes() {
  await connection();
  const days = groupByDay(await findFreeTimes(24)).slice(0, DAYS_SHOWN);

  return (
    <section
      aria-labelledby="next-free-times"
      style={stagger(3)}
      className="rise rounded-xl border border-line bg-surface px-5 py-5 shadow-[0_24px_48px_-28px_rgb(43_16_41/0.35)] sm:px-7 sm:py-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="next-free-times" className="font-serif text-xl">
          Next free times
        </h2>
        <Link href="/book" className={`text-sm ${link}`}>
          All times
        </Link>
      </div>

      {days.length === 0 ?
        <p className={`mt-4 ${mutedText}`}>No free times right now. New ones are added every week.</p>
      : <div className="mt-5 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Two days are enough on a phone, where the columns stack */}
          {days.map((times, i) => (
            <div key={times[0].id} style={stagger(4 + i)} className={`rise ${i >= 2 ? "max-sm:hidden" : ""}`}>
              <h3 className="border-b border-line pb-2">
                <span className="font-semibold">{weekday.format(times[0].startsAt)}</span>{" "}
                <span className={`text-sm ${mutedText}`}>{date.format(times[0].startsAt)}</span>
              </h3>
              <ul className="mt-3 space-y-2">
                {times.slice(0, TIMES_PER_DAY).map((time) => (
                  <li key={time.id}>
                    <Link
                      href={`/book/${time.id}`}
                      aria-label={`Book ${time.service.name} ${formatTimeSlot(time.startsAt, time.endsAt)}`}
                      className={`group flex items-baseline justify-between gap-3 rounded-lg bg-brand-soft px-3 py-2 transition-[background-color,color,translate] duration-200 hover:-translate-y-0.5 hover:bg-brand hover:text-on-brand ${focusRing}`}>
                      <span className="min-w-0">
                        <span className="block font-semibold tabular-nums">
                          {formatTimeRange(time.startsAt, time.endsAt)}
                        </span>
                        <span className="block truncate text-sm">{time.service.name}</span>
                      </span>
                      <span className={`shrink-0 text-sm tabular-nums ${mutedText} group-hover:text-on-brand`}>
                        {formatDuration(time.service.durationMinutes)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      }
    </section>
  );
}

// Same size as the real thing, so the page doesn't jump when it arrives
export function NextFreeTimesFallback() {
  return <div aria-hidden="true" className="h-[17rem] rounded-xl border border-line bg-surface" />;
}
