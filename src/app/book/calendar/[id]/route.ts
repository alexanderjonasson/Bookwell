import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/bookings";
import { getSession } from "@/lib/dal";
import { createBookingIcs } from "@/lib/calendar-file";

// Downloads one of your own bookings as a calendar file
export async function GET(request: Request, { params }: RouteContext<"/book/calendar/[id]">) {
  const session = await getSession();
  if (!session) return new Response("Sign in to see your bookings", { status: 401 });

  const id = parseId((await params).id);
  // userId in the where clause: you can only download your own bookings
  const booking =
    id !== null ?
      await prisma.booking.findFirst({
        where: { id, userId: session.user.id },
        include: { timeSlot: { include: { service: true } } },
      })
    : null;
  if (!booking) return new Response("Booking not found", { status: 404 });

  const { startsAt, endsAt, service } = booking.timeSlot;
  const ics = createBookingIcs(
    { id: booking.id, serviceName: service.name, startsAt, endsAt, note: booking.note },
    new URL(request.url).origin,
  );

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="booking-${booking.id}.ics"`,
    },
  });
}
