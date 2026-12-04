// Days are plain "YYYY-MM-DD" strings in Stockholm time and only become
// exact moments at the edges (stockholmTimeToDate), so daylight saving
// can't shift a day.
import { stockholmTimeToDate, TIME_ZONE } from "./time-zone";

const DAY_MS = 24 * 60 * 60 * 1000;

const dateParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function partsOf(moment: Date) {
  return Object.fromEntries(
    dateParts.formatToParts(moment).map((part) => [part.type, part.value]),
  );
}

// The calendar day a moment falls on in Stockholm, e.g. "2026-12-07"
export function stockholmDay(moment: Date): string {
  const parts = partsOf(moment);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

// Minutes since midnight in Stockholm, e.g. 09:30 → 570
export function minutesIntoDay(moment: Date): number {
  const parts = partsOf(moment);
  return Number(parts.hour) * 60 + Number(parts.minute);
}

// Day arithmetic on the calendar date itself, so it is never off by an hour
function toUtcNoon(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date, 12);
}

function fromUtc(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  return fromUtc(toUtcNoon(day) + days * DAY_MS);
}

// The Monday of the week a day belongs to
export function startOfWeek(day: string): string {
  const weekday = new Date(toUtcNoon(day)).getUTCDay(); // 0 = Sunday
  return addDays(day, -((weekday + 6) % 7));
}

export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

// The ISO week number used in Sweden: weeks start on Monday, and week 1 is
// the week with the year's first Thursday
export function weekNumber(day: string): number {
  const thursday = addDays(startOfWeek(day), 3);
  const yearStart = Date.UTC(Number(thursday.slice(0, 4)), 0, 1, 12);
  return Math.floor((toUtcNoon(thursday) - yearStart) / (7 * DAY_MS)) + 1;
}

// The week to show from the ?week= search parameter: any day in it works,
// and anything that isn't a real date falls back to this week
export function weekFromParam(param: unknown, today: string): string {
  if (typeof param === "string" && /^\d{4}-\d{2}-\d{2}$/.test(param)) {
    const roundTrip = fromUtc(toUtcNoon(param));
    if (roundTrip === param) return startOfWeek(param);
  }
  return startOfWeek(today);
}

// The exact moments a week runs between, for the database query
export function weekRange(monday: string) {
  return {
    from: stockholmTimeToDate(monday, "00:00"),
    to: stockholmTimeToDate(addDays(monday, 7), "00:00"),
  };
}

// The hours the calendar shows: 08–18, widened to fit every time in the week
export function visibleHours(times: { startsAt: Date; endsAt: Date }[]) {
  let first = 8;
  let last = 18;
  for (const time of times) {
    first = Math.min(first, Math.floor(minutesIntoDay(time.startsAt) / 60));
    const end = minutesIntoDay(time.endsAt);
    // A time that ends at or after midnight ends at the bottom of the day
    const endHour = stockholmDay(time.endsAt) === stockholmDay(time.startsAt) ? Math.ceil(end / 60) : 24;
    last = Math.max(last, endHour);
  }
  return { first, last };
}

// Groups times by the day they are on in Stockholm, keeping their order
export function groupByDay<T extends { startsAt: Date }>(times: T[]): T[][] {
  const days = new Map<string, T[]>();
  for (const time of times) {
    const day = stockholmDay(time.startsAt);
    days.set(day, [...(days.get(day) ?? []), time]);
  }
  return [...days.values()];
}
