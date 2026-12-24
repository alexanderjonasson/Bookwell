import { describe, expect, it } from "vitest";
import { createBookingIcs } from "./calendar-file";

const booking = {
  id: 7,
  serviceName: "Interview practice",
  startsAt: new Date("2026-12-07T08:00:00Z"),
  endsAt: new Date("2026-12-07T09:00:00Z"),
  note: null,
};

describe("createBookingIcs", () => {
  it("writes the event in UTC with CRLF line endings", () => {
    const ics = createBookingIcs(booking, "https://bookwell.example");

    expect(ics).toContain("DTSTART:20261207T080000Z\r\n");
    expect(ics).toContain("DTEND:20261207T090000Z\r\n");
    expect(ics).toContain("SUMMARY:Interview practice\r\n");
    expect(ics).toContain("UID:booking-7-20261207T080000Z@bookwell\r\n");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("escapes special characters in the message", () => {
    const ics = createBookingIcs({ ...booking, note: "CV; cover letter, and\nportfolio" }, "https://x.se");

    expect(ics).toContain("Your message: CV\\; cover letter\\, and\\nportfolio");
  });

  it("folds lines longer than 75 characters", () => {
    const ics = createBookingIcs({ ...booking, note: "a".repeat(300) }, "https://x.se");

    for (const line of ics.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
    // Unfolding gives back the whole message
    expect(ics.replace(/\r\n /g, "")).toContain("a".repeat(300));
  });

  it("never splits an emoji when folding", () => {
    const ics = createBookingIcs({ ...booking, note: "😀".repeat(100) }, "https://x.se");

    // A lone half of a surrogate pair would be written as \uFFFD
    expect(ics).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
  });
});
