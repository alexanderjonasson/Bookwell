import { z } from "zod";

export const maxNoteLength = 500;

// So one customer can't take every free time
export const MAX_UPCOMING_BOOKINGS = 10;

// Where to go after signing in: the time the visitor had picked, if any. Only
// an id is carried along, never an address, so a link can't lead elsewhere
export function pathAfterSignIn(time: unknown): string {
  const { data: id } = z.int32().positive().safeParse(Number(time));
  return id ? `/book/${id}` : "/book";
}

type ParseResult =
  | { success: true; data: { timeSlotId: number; note: string | null } }
  | { success: false; error: string };

const bookingSchema = z.object({
  timeSlotId: z.coerce
    .number({ error: "Something went wrong, try again" })
    .int({ error: "Something went wrong, try again" })
    .positive({ error: "Something went wrong, try again" }),
  note: z.string().trim().max(maxNoteLength, {
    error: `The message can be at most ${maxNoteLength} characters`,
  }),
});

export function parseBooking(values: {
  timeSlotId: string;
  note: string;
}): ParseResult {
  const result = bookingSchema.safeParse(values);

  if (!result.success) {
    return { success: false, error: result.error.issues[0].message };
  }

  const { timeSlotId, note } = result.data;
  return { success: true, data: { timeSlotId, note: note || null } };
}
