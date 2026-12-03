import { expect, test } from "@playwright/test";
import { createService, createTimeSlot, resetDatabase } from "./db";
import { daysFromNow } from "./helpers";

test.beforeEach(async () => {
  await resetDatabase();
});

// Writes straight to the database, past the app's own overlap check, the
// way two requests saving at the same moment would get past it
test("the database refuses overlapping times on its own", async () => {
  const serviceId = await createService();
  const at = (hour: number, minute = 0) => {
    const date = daysFromNow(3, hour);
    date.setMinutes(minute);
    return date;
  };

  await createTimeSlot(at(9), at(10), serviceId);

  // Starts inside, ends inside, and covers the whole existing time
  for (const [start, end] of [
    [at(9, 30), at(10, 30)],
    [at(8, 30), at(9, 30)],
    [at(8), at(11)],
  ]) {
    await expect(createTimeSlot(start, end, serviceId)).rejects.toThrow(/TimeSlot_no_overlap/);
  }

  // Back to back is fine: a time may start exactly when another ends
  await createTimeSlot(at(10), at(11), serviceId);
  await createTimeSlot(at(8), at(9), serviceId);

  // A time can't end before it starts
  await expect(createTimeSlot(at(14), at(13), serviceId)).rejects.toThrow(
    /TimeSlot_ends_after_start/,
  );
});
