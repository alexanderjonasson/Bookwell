import { describe, expect, it } from "vitest";
import {
  addDays,
  minutesIntoDay,
  startOfWeek,
  stockholmDay,
  visibleHours,
  weekDays,
  weekFromParam,
  weekNumber,
  weekRange,
  groupByDay,
} from "./calendar";

// As in the other tests, moments are written in UTC ("Z"), so the results
// are the same on any computer.
describe("days in Stockholm", () => {
  it("knows which day a moment falls on, even late in the evening", () => {
    // 23:30 UTC on 6 Dec is already 00:30 on 7 Dec in Stockholm
    expect(stockholmDay(new Date("2026-12-06T23:30:00Z"))).toBe("2026-12-07");
    expect(minutesIntoDay(new Date("2026-12-06T23:30:00Z"))).toBe(30);
  });

  it("counts minutes into the day in summer and winter time", () => {
    expect(minutesIntoDay(new Date("2026-07-01T07:30:00Z"))).toBe(9 * 60 + 30);
    expect(minutesIntoDay(new Date("2026-12-01T08:30:00Z"))).toBe(9 * 60 + 30);
  });

  it("adds days across months, years and leap days", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("weeks", () => {
  it("start on Monday", () => {
    expect(startOfWeek("2026-12-07")).toBe("2026-12-07"); // Monday
    expect(startOfWeek("2026-12-10")).toBe("2026-12-07"); // Thursday
    expect(startOfWeek("2026-12-13")).toBe("2026-12-07"); // Sunday
  });

  it("have seven days", () => {
    expect(weekDays("2026-12-28")).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });

  it("are numbered the way Swedish calendars do", () => {
    expect(weekNumber("2026-12-07")).toBe(50);
    expect(weekNumber("2026-01-01")).toBe(1);
    // 2026 has 53 weeks, and 1 January 2027 still belongs to week 53
    expect(weekNumber("2026-12-31")).toBe(53);
    expect(weekNumber("2027-01-01")).toBe(53);
    expect(weekNumber("2027-01-04")).toBe(1);
  });

  it("run from Monday midnight to the next Monday midnight in Stockholm", () => {
    expect(weekRange("2026-12-07")).toEqual({
      from: new Date("2026-12-06T23:00:00Z"),
      to: new Date("2026-12-13T23:00:00Z"),
    });
  });

  it("are an hour short when the clocks go forward", () => {
    // Summer time starts on Sunday 29 March 2026
    const { from, to } = weekRange("2026-03-23");
    expect((to.getTime() - from.getTime()) / 3_600_000).toBe(7 * 24 - 1);
  });
});

describe("weekFromParam", () => {
  const today = "2026-12-10";

  it("shows this week without a parameter", () => {
    expect(weekFromParam(undefined, today)).toBe("2026-12-07");
  });

  it("accepts any day of the week", () => {
    expect(weekFromParam("2026-12-16", today)).toBe("2026-12-14");
  });

  it("falls back to this week for anything that isn't a real date", () => {
    for (const param of ["", "next week", "2026-13-01", "2026-02-30", ["2026-12-14"]]) {
      expect(weekFromParam(param, today)).toBe("2026-12-07");
    }
  });
});

describe("visibleHours", () => {
  const time = (start: string, end: string) => ({ startsAt: new Date(start), endsAt: new Date(end) });

  it("shows 08–18 by default", () => {
    expect(visibleHours([])).toEqual({ first: 8, last: 18 });
  });

  it("widens to fit early and late times", () => {
    expect(
      visibleHours([
        time("2026-12-07T06:30:00Z", "2026-12-07T07:00:00Z"), // 07:30–08:00
        time("2026-12-08T18:00:00Z", "2026-12-08T19:15:00Z"), // 19:00–20:15
      ]),
    ).toEqual({ first: 7, last: 21 });
  });

  it("lets a time that runs past midnight end at the bottom of the day", () => {
    expect(visibleHours([time("2026-12-07T21:30:00Z", "2026-12-07T23:30:00Z")])).toEqual({
      first: 8,
      last: 24,
    });
  });
});

describe("groupByDay", () => {
  it("groups by the day in Stockholm, not in UTC", () => {
    // 23:30 UTC on 1 December is already 2 December in Stockholm (UTC+1)
    const before = { startsAt: new Date("2026-12-01T10:00:00Z") };
    const late = { startsAt: new Date("2026-12-01T23:30:00Z") };
    const morning = { startsAt: new Date("2026-12-02T08:00:00Z") };

    expect(groupByDay([before, late, morning])).toEqual([[before], [late, morning]]);
  });

  it("returns nothing for no times", () => {
    expect(groupByDay([])).toEqual([]);
  });
});
