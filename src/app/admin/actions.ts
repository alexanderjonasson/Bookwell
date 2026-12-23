"use server";

import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";
import { maxNoteLength } from "@/lib/bookings";
import { requireAdmin } from "@/lib/dal";
import { isOverlappingTimeError } from "@/lib/db-errors";
import {
  calculateEnd,
  parseTimeSlot,
  type TimeSlotValues,
} from "@/lib/time-slots";

const OVERLAP_MESSAGE = "This time overlaps with an existing time";

export type TimeSlotFormState =
  | { error: string; values: TimeSlotValues }
  | { success: true }
  | null;

export async function createTimeSlot(
  _prevState: TimeSlotFormState,
  formData: FormData,
): Promise<TimeSlotFormState> {
  // Server Actions can be called directly, so the role is checked here too
  await requireAdmin();

  const values = {
    serviceId: String(formData.get("serviceId") ?? ""),
    date: String(formData.get("date") ?? ""),
    startTime: String(formData.get("startTime") ?? ""),
  };

  const result = parseTimeSlot(values);

  if (!result.success) {
    return { error: result.error, values };
  }

  const { serviceId, startsAt } = result.data;

  const service = await prisma.service.findFirst({
    where: { id: serviceId, isActive: true },
  });
  if (!service) {
    return { error: "Pick a service", values };
  }

  const endsAt = calculateEnd(startsAt, service.durationMinutes);

  // Two times overlap if one starts before the other ends, and vice versa.
  // This check gives a quick answer; the database has the final say below.
  const overlapping = await prisma.timeSlot.findFirst({
    where: { startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
  });

  if (overlapping) {
    return { error: OVERLAP_MESSAGE, values };
  }

  try {
    await prisma.timeSlot.create({ data: { serviceId, startsAt, endsAt } });
  } catch (error) {
    // Another overlapping time was saved between the check and this write
    if (isOverlappingTimeError(error)) {
      return { error: OVERLAP_MESSAGE, values };
    }
    throw error;
  }
  refresh();
  return { success: true };
}

export async function deleteTimeSlot(formData: FormData) {
  await requireAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  // Only free times: deleting a booked one would delete the booking with it,
  // and nobody would tell the customer. Checked here, since the page may be old.
  await prisma.$transaction(async (tx) => {
    // Locks the time first. A customer booking it at this very moment is either
    // done before the check below, or finds the time gone.
    await tx.$queryRaw`SELECT 1 FROM "TimeSlot" WHERE "id" = ${id} FOR UPDATE`;
    await tx.timeSlot.deleteMany({ where: { id, booking: { is: null } } });
  });
  refresh();
}

// For when the business can't keep the time. The time goes too, or the next
// customer would book it, and the customer gets a notice with the message.
export async function cancelBookedTime(formData: FormData) {
  await requireAdmin();

  // The booking's id, not the time's: if this customer has cancelled and
  // someone else booked since the page was opened, their booking is left alone
  const id = Number(formData.get("bookingId"));
  if (!Number.isInteger(id)) return;
  // The form stops at the same length, so only a hand-made request is cut
  const message = String(formData.get("message") ?? "").trim().slice(0, maxNoteLength) || null;

  await prisma.$transaction(async (tx) => {
    // Locked, so the customer can't cancel it halfway through
    await tx.$queryRaw`SELECT 1 FROM "Booking" WHERE "id" = ${id} FOR UPDATE`;
    const booking = await tx.booking.findFirst({
      where: { id, timeSlot: { startsAt: { gt: new Date() } } },
      include: { timeSlot: { include: { service: true } } },
    });
    if (!booking) return;

    const { service, startsAt, endsAt } = booking.timeSlot;
    await tx.cancelledTime.create({
      data: { userId: booking.userId, serviceName: service.name, startsAt, endsAt, message },
    });
    // Deletes the booking with it
    await tx.timeSlot.delete({ where: { id: booking.timeSlotId } });
  });
  refresh();
}
