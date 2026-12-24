import Link from "next/link";
import { connection } from "next/server";
import { groupByDay } from "@/lib/calendar";
import { findFreeTimes } from "@/lib/free-times";
import { formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { TIME_ZONE } from "@/lib/time-zone";
import { focusRing, link, mutedText, stagger } from "@/lib/ui";

const dayLabel = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long" });
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });

// Six days fill the wide page; narrower screens show the first three
const DAYS_SHOWN = 6;
const TIMES_PER_DAY = 5;

// The real next free times, written on the right-hand page of the start
// page's appointment book: a ruled line per time with the hour in the
// margin. Each time links to its booking page (which asks visitors to sign
// in first).
export async function NextFreeTimes() {
  await connection();
  const days = groupByDay(await findFreeTimes(30)).slice(0, DAYS_SHOWN);
  // Rows are inked in one after another across the days
  let row = 0;

  return (
    <section aria-labelledby="next-free-times">
      <div className="flex items-baseline gap-4 pr-12">
        <h2 id="next-free-times" className="font-serif text-2xl">
          Next free times
        </h2>
        <Link href="/book" className={`text-sm ${link}`}>
          All times
        </Link>
      </div>

      {days.length === 0 ?
        <p className={`mt-4 ${mutedText}`}>No free times right now. New ones are added every week.</p>
      : <div className="grid gap-x-8 xl:grid-cols-3 max-xl:[&>:nth-child(n+4)]:hidden">
        {days.map((times) => (
          <div key={times[0].id} className="mt-6">
            <h3 className="border-b-2 border-ink pb-1.5 font-semibold">{dayLabel.format(times[0].startsAt)}</h3>
            <ul>
              {times.slice(0, TIMES_PER_DAY).map((time) => (
                <li key={time.id} style={stagger(row++)} className="ink border-b border-line">
                  <Link
                    href={`/book/${time.id}`}
                    aria-label={`Book ${time.service.name} ${formatTimeSlot(time.startsAt, time.endsAt)}`}
                    data-service={time.serviceId}
                    className={`time-row group grid grid-cols-[3.75rem_1fr_auto] items-baseline ${focusRing}`}>
                    {/* The margin of the page, with the hour */}
                    <span className={`border-r border-brand/30 py-2.5 text-sm tabular-nums ${mutedText}`}>
                      {clock.format(time.startsAt)}
                    </span>
                    <span className="min-w-0 px-3 py-2.5 font-medium group-hover:text-brand-ink">{time.service.name}</span>
                    {/* The length gives way to "Book" while the row is pointed at */}
                    <span className={`time-length py-2.5 pr-1 text-sm tabular-nums ${mutedText}`}>
                      {formatDuration(time.service.durationMinutes)}
                    </span>
                    <span aria-hidden="true" className="time-book py-2.5 pr-1 text-sm font-semibold text-brand-ink">
                      Book &rarr;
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

// About the size of the real thing, so the page doesn't jump when it arrives
export function NextFreeTimesFallback() {
  return <div aria-hidden="true" className="h-[37.5rem]" />;
}
