"use server";

import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";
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
