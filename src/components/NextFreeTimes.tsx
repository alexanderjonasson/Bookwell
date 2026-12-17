import Link from "next/link";
import { connection } from "next/server";
import { LogoMark } from "@/components/Logo";
import { groupByDay } from "@/lib/calendar";
import { findFreeTimes } from "@/lib/free-times";
import { formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { TIME_ZONE } from "@/lib/time-zone";
import { focusRing, link, mutedText, stagger } from "@/lib/ui";

const dayLabel = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long" });
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });

const DAYS_SHOWN = 2;
const TIMES_PER_DAY = 3;

// The real next free times, set out like a page in a paper appointment book:
// a ruled line per time, the hour in the margin, and the logo's ribbon
// keeping the place. Each time links to its booking page (which asks
// visitors to sign in first).
export async function NextFreeTimes() {
  await connection();
  const days = groupByDay(await findFreeTimes(24)).slice(0, DAYS_SHOWN);

  return (
    <section
      aria-labelledby="next-free-times"
      style={stagger(2)}
      className="rise relative rounded-xl border border-line bg-surface px-5 pt-6 pb-4 shadow-[0_24px_48px_-28px_rgb(43_16_41/0.35)] sm:px-7">
      <LogoMark className="absolute -top-px right-6 h-11 w-8 sm:right-8" />
      <div className="flex items-baseline gap-4 pr-12">
        <h2 id="next-free-times" className="font-serif text-xl">
          Next free times
        </h2>
        <Link href="/book" className={`text-sm ${link}`}>
          All times
        </Link>
      </div>

      {days.length === 0 ?
        <p className={`mt-4 pb-2 ${mutedText}`}>No free times right now. New ones are added every week.</p>
      : days.map((times) => (
          <div key={times[0].id} className="mt-5">
            <h3 className="border-b-2 border-ink pb-1.5 font-semibold">{dayLabel.format(times[0].startsAt)}</h3>
            <ul>
              {times.slice(0, TIMES_PER_DAY).map((time) => (
                <li key={time.id} className="border-b border-line">
                  <Link
                    href={`/book/${time.id}`}
                    aria-label={`Book ${time.service.name} ${formatTimeSlot(time.startsAt, time.endsAt)}`}
                    className={`group grid grid-cols-[4rem_1fr_auto] items-baseline transition-colors duration-200 hover:bg-brand-soft ${focusRing}`}>
                    {/* The margin of the page, with the hour */}
                    <span className={`border-r border-brand/30 py-2.5 text-sm tabular-nums ${mutedText}`}>
                      {clock.format(time.startsAt)}
                    </span>
                    <span className="truncate px-3 py-2.5 font-medium group-hover:text-brand-ink">{time.service.name}</span>
                    <span className={`py-2.5 pr-1 text-sm tabular-nums ${mutedText}`}>
                      {formatDuration(time.service.durationMinutes)}
                    </span>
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
  return <div aria-hidden="true" className="h-[23rem] rounded-xl border border-line bg-surface" />;
}
