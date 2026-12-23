import { expect, test } from "@playwright/test";
import { bookTimeSlot, countBookings, createTimeSlot, resetDatabase } from "./db";
import { daysFromNow, signUp } from "./helpers";

test.beforeEach(async () => {
  await resetDatabase();
});

test("a customer can't cancel or download someone else's booking", async ({ page }) => {
  const kims = daysFromNow(1, 9);
  const bos = daysFromNow(1, 11);
  await createTimeSlot(kims, daysFromNow(1, 10));
  await createTimeSlot(bos, daysFromNow(1, 12));
  await signUp(page, "Kim Customer", "kim@example.test");
  await page.context().clearCookies();
  await signUp(page, "Bo Customer", "bo@example.test");
  await bookTimeSlot(kims, "kim@example.test"); // id 1
  await bookTimeSlot(bos, "bo@example.test"); // id 2
  await page.goto("/book");
  const myBookings = page.getByRole("region", { name: "Your bookings" });
  const cancel = myBookings.getByRole("button", { name: /^Cancel Consultation/ });
  await expect(cancel).toHaveCount(1);

  // Bo's own file can be downloaded, so a 404 for Kim's means it was refused
  expect((await page.request.get("/book/calendar/2")).status()).toBe(200);
  expect((await page.request.get("/book/calendar/1")).status()).toBe(404);

  // Bo changes the hidden id in the form to Kim's booking
  await myBookings.locator('input[name="id"]').evaluate((field: HTMLInputElement) => (field.value = "1"));
  const answer = page.waitForResponse((response) => response.request().method() === "POST");
  await cancel.click();
  expect((await answer).status()).toBe(200);
  await (await answer).finished();
  expect(await countBookings()).toBe(2);

  // The same form with Bo's own id does cancel
  await page.reload();
  await cancel.click();
  await expect(myBookings).toContainText("You have no upcoming bookings");
  expect(await countBookings()).toBe(1);
});
