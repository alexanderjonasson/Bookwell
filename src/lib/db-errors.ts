// Recognises the errors the database raises when one of its own rules stops
// a write, so the app can turn them into a friendly message.
import { Prisma } from "@/generated/prisma/client";

// Set in prisma/migrations/20261203150000_no_overlapping_times
export const NO_OVERLAP_CONSTRAINT = "TimeSlot_no_overlap";

// True when a time was refused because it overlaps another time: either by
// the exclusion constraint, or because another time already starts at the
// same moment (TimeSlot.startsAt is @unique).
export function isOverlappingTimeError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (error.code === "P2002") return true;
  // Errors from a Postgres rule that Prisma has no code of its own for carry
  // the database's message in meta, which names the constraint
  return JSON.stringify(error.meta ?? {}).includes(NO_OVERLAP_CONSTRAINT);
}
