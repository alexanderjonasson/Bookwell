// An iCalendar (.ics) file for one booking, so customers can add it to
// Google Calendar, Outlook or Apple Calendar. Times are written in UTC,
// which every calendar app converts to the reader's own time zone.

type CalendarBooking = {
  id: number;
  serviceName: string;
  startsAt: Date;
  endsAt: Date;
  note: string | null;
};

// 2026-12-07T08:00:00.000Z -> 20261207T080000Z
const icsTime = (moment: Date) => moment.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// Commas, semicolons, backslashes and line breaks have a meaning in .ics text
const escapeText = (text: string) =>
  text.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, "\\n");

// Lines longer than 75 characters must be folded: continued on the next
// line, which starts with a space.
// The u flag keeps emoji whole.
// shortcut: counts characters, not bytes, so a line full of å/ä/ö can pass
// 75 bytes; calendar apps accept that, fold by bytes if one ever doesn't.
const fold = (line: string) => line.match(/.{1,73}/gu)?.join("\r\n ") ?? "";

export function createBookingIcs(booking: CalendarBooking, siteUrl: string) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bookwell//Booking//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // With the start time: ids are used again when the demo resets, and a
    // calendar replaces an event that has the same UID
    `UID:booking-${booking.id}-${icsTime(booking.startsAt)}@bookwell`,
    `DTSTAMP:${icsTime(new Date())}`,
    `DTSTART:${icsTime(booking.startsAt)}`,
    `DTEND:${icsTime(booking.endsAt)}`,
    `SUMMARY:${escapeText(booking.serviceName)}`,
    `DESCRIPTION:${escapeText(
      [booking.note && `Your message: ${booking.note}`, `Cancel or see your bookings: ${siteUrl}/book`]
        .filter(Boolean)
        .join("\n"),
    )}`,
    `URL:${siteUrl}/book`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
