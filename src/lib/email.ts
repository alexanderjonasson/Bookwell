// Booking confirmations by email, sent through Resend's HTTP API.
// Without RESEND_API_KEY and EMAIL_FROM nothing is sent, so local
// development, the tests and the demo accounts never send real email.
// Sign-up doesn't verify addresses, so anyone can enter someone else's: the
// email carries no text the customer typed (name or message), or it could
// be used to send phishing from our domain.
import "server-only";

import { createBookingIcs } from "./calendar-file";
import { formatTimeSlot } from "./format";

type Confirmation = {
  to: { email: string };
  booking: { id: number; serviceName: string; startsAt: Date; endsAt: Date };
  siteUrl: string;
};

export async function sendBookingConfirmation({ to, booking, siteUrl }: Confirmation) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  // example.com is reserved: the demo accounts and test users live there
  if (!apiKey || !from || to.email.endsWith("@example.com")) return;

  const time = formatTimeSlot(booking.startsAt, booking.endsAt);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to.email],
      subject: `Booked: ${booking.serviceName}, ${time}`,
      text: [
        "Hi,",
        "",
        `You're booked for ${booking.serviceName} on ${time} (Stockholm time).`,
        "",
        `Need to cancel? You can do it here: ${siteUrl}/book`,
        "",
        "The attached file adds the booking to your calendar.",
      ].join("\n"),
      attachments: [
        {
          filename: "booking.ics",
          content: Buffer.from(createBookingIcs({ ...booking, note: null }, siteUrl)).toString("base64"),
        },
      ],
    }),
  });

  if (!response.ok) {
    // The booking is already saved, so a failed email is logged, not shown
    console.error("Booking confirmation email failed", response.status, await response.text());
  }
}
