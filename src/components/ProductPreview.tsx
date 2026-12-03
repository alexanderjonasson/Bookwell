// A picture of the admin calendar, drawn with the app's own styles instead of
// a screenshot, so it follows the theme and stays sharp at any size.
// It is decorative: the page describes the same things in words.

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];

// [day, start row, length in rows, booked?] on a grid of half hours from 09:00
const times: [number, number, number, boolean][] = [
  [0, 0, 2, true],
  [0, 4, 1, false],
  [1, 1, 3, false],
  [2, 0, 2, false],
  [2, 3, 2, true],
  [3, 2, 1, true],
  [3, 4, 2, false],
  [4, 0, 1, false],
  [4, 2, 3, true],
];

export function ProductPreview() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xl shadow-ink/5">
      {/* Window bar */}
      <div className="flex items-center gap-1.5 border-b border-line bg-surface-2 px-4 py-3">
        <span className="size-2.5 rounded-full bg-line-strong" />
        <span className="size-2.5 rounded-full bg-line-strong" />
        <span className="size-2.5 rounded-full bg-line-strong" />
        <span className="ml-3 rounded-md bg-surface px-3 py-0.5 text-[11px] text-muted">bookwell / admin / calendar</span>
      </div>

      <div className="p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Week 50</p>
            <p className="text-xs text-muted">4 of 9 times booked</p>
          </div>
          <div className="flex gap-1.5">
            <span className="rounded-lg border border-line px-2 py-1 text-[11px] text-muted">← Prev</span>
            <span className="rounded-lg border border-line px-2 py-1 text-[11px] text-muted">Next →</span>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {days.map((day, i) => (
            <div key={day}>
              <p className={`mb-1.5 rounded-md py-1 text-center text-[11px] font-semibold ${i === 2 ? "bg-brand text-on-brand" : "text-muted"}`}>
                {day}
              </p>
              <div className="relative h-44 rounded-md bg-[repeating-linear-gradient(to_bottom,var(--line)_0,var(--line)_1px,transparent_1px,transparent_2.2rem)]">
                {times
                  .filter(([d]) => d === i)
                  .map(([, start, length, booked]) => (
                    <div
                      key={start}
                      className={`absolute inset-x-0.5 rounded-md px-1.5 py-1 text-[10px] leading-tight ${
                        booked ?
                          "bg-brand text-on-brand"
                        : "border border-dashed border-brand/60 bg-brand-soft text-brand-ink"
                      }`}
                      style={{ top: `${start * 1.1}rem`, height: `${length * 1.1 - 0.15}rem` }}>
                      {booked ? "Booked" : "Free"}
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
