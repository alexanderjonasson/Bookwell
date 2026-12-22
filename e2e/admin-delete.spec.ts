import { expect, test } from "@playwright/test";
import { bookTimeSlot, createTimeSlot, makeAdmin, resetDatabase, startBooking } from "./db";
import { daysFromNow, signUp } from "./helpers";

test.beforeEach(async () => {
  await resetDatabase();
});

// Deleting a time used to delete its booking too, without telling anyone
test("the admin can delete free times but never a booked one", async ({ page }) => {
  const free = daysFromNow(1, 9);
  const booked = daysFromNow(1, 11);
  await createTimeSlot(free, daysFromNow(1, 10));
  await createTimeSlot(booked, daysFromNow(1, 12));

  await signUp(page, "Kim Customer", "kim@example.test");
  await page.context().clearCookies();
  await signUp(page, "Anna Admin", "admin@example.test");
  await makeAdmin("admin@example.test");
  await page.goto("/admin");

  const upcoming = page.getByRole("region", { name: "Upcoming times" });
  const deleteButtons = upcoming.getByRole("button", { name: /^Delete / });
  await expect(deleteButtons).toHaveCount(2);

  // Kim books the 11:00 time while the admin still has the page open
  await bookTimeSlot(booked, "kim@example.test");
  await deleteButtons.nth(1).click();

  await expect(upcoming).toContainText("Booked by Kim Customer");
  await page.reload();
  await expect(upcoming).toContainText("Booked by Kim Customer");
  // A booked time has no delete button; the free one can still go
  await expect(deleteButtons).toHaveCount(1);
  await deleteButtons.click();
  await expect(upcoming.getByRole("listitem")).toHaveCount(1);
});

test("a booking made while the admin deletes the time is kept", async ({ page }) => {
  const startsAt = daysFromNow(1, 9);
  await createTimeSlot(startsAt, daysFromNow(1, 10));
  await signUp(page, "Kim Customer", "kim@example.test");
  await page.context().clearCookies();
  await signUp(page, "Anna Admin", "admin@example.test");
  await makeAdmin("admin@example.test");
  await page.goto("/admin");

  const upcoming = page.getByRole("region", { name: "Upcoming times" });
  const saveBooking = await startBooking(startsAt, "kim@example.test");
  await upcoming.getByRole("button", { name: /^Delete / }).click();
  await saveBooking();

  await expect(upcoming).toContainText("Booked by Kim Customer");
});
