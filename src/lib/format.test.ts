import { describe, expect, it } from "vitest";
import { formatDayHeading, formatTimeRange, formatTimeSlot } from "./format";

describe("formatTimeSlot", () => {
  it("shows the day, date and both times in Stockholm time", () => {
    // 08:00 UTC is 09:00 in Stockholm in winter
    const text = formatTimeSlot(
      new Date("2026-12-01T08:00:00Z"),
      new Date("2026-12-01T09:30:00Z"),
    );

    expect(text).toBe("Tue 1 Dec, 09:00–10:30");
  });
});

describe("formatDayHeading and formatTimeRange", () => {
  it("name the day in full, and give the times alone", () => {
    const start = new Date("2026-12-04T08:00:00Z");
    expect(formatDayHeading(start)).toBe("Friday 4 December");
    expect(formatTimeRange(start, new Date("2026-12-04T08:45:00Z"))).toBe("09:00–09:45");
  });

  it("use the Stockholm day, even just after midnight", () => {
    // 23:30 UTC on 3 December is 00:30 on 4 December in Stockholm
    expect(formatDayHeading(new Date("2026-12-03T23:30:00Z"))).toBe("Friday 4 December");
  });
});
