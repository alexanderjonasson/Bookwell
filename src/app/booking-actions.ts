"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { MAX_UPCOMING_BOOKINGS, parseBooking } from "@/lib/bookings";
import { sendBookingConfirmation } from "@/lib/email";

export type BookingFormState = { error: string; note: string } | null;

export async function bookTimeSlot(
  _prevState: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const session = await requireUser();

  const values = {
    timeSlotId: String(formData.get("timeSlotId") ?? ""),
    note: String(formData.get("note") ?? ""),
  };

  const result = parseBooking(values);
  if (!result.success) {
    return { error: result.error, note: values.note };
  }

  const { timeSlotId, note } = result.data;

  // The time must still be in the future and its service still offered
  const timeSlot = await prisma.timeSlot.findUnique({
    where: { id: timeSlotId },
    include: { service: true },
  });

  if (
    !timeSlot ||
    timeSlot.startsAt <= new Date() ||
    !timeSlot.service.isActive
  ) {
    return { error: "This time is no longer available", note: values.note };
  }

  let bookingId: number;
  try {
    const booking = await prisma.$transaction(async (tx) => {
      // Locks the customer first, so bookings sent at the same moment are
      // counted one by one
      await tx.$queryRaw`SELECT 1 FROM "user" WHERE "id" = ${session.user.id} FOR UPDATE`;
      const upcoming = await tx.booking.count({
        where: { userId: session.user.id, timeSlot: { startsAt: { gt: new Date() } } },
      });
      if (upcoming >= MAX_UPCOMING_BOOKINGS) return null;
      return tx.booking.create({ data: { timeSlotId, userId: session.user.id, note } });
    });
    if (!booking) {
      return {
        error: `You already have ${MAX_UPCOMING_BOOKINGS} upcoming bookings. Cancel one to book another.`,
        note: values.note,
      };
    }
    bookingId = booking.id;
    const siteUrl = (await headers()).get("origin") ?? "";
    // Sent after the response, so the customer never waits for the email
    after(() =>
      sendBookingConfirmation({
        to: session.user,
        booking: {
          id: booking.id,
          serviceName: timeSlot.service.name,
          startsAt: timeSlot.startsAt,
          endsAt: timeSlot.endsAt,
        },
        siteUrl,
      }),
    );
  } catch (error) {
    // P2002 = unique constraint failed: someone else booked it first
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Sorry, someone just booked this time", note: values.note };
    }
    // P2003 = the time itself is gone: the admin just deleted it
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return { error: "This time is no longer available", note: values.note };
    }
    throw error;
  }

  redirect(`/book?booked=${bookingId}`);
}

export async function cancelBooking(formData: FormData) {
  const session = await requireUser();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  // userId in the where clause: you can only cancel your own bookings.
  // A page left open can still show a booking that has started since
  await prisma.booking.deleteMany({
    where: { id, userId: session.user.id, timeSlot: { startsAt: { gt: new Date() } } },
  });
  refresh();
}
