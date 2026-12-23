import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { bookTimeSlot, countBookings, createTimeSlot, makeAdmin, resetDatabase } from "./db";
import { daysFromNow, signIn, signUp } from "./helpers";

const startsAt = daysFromNow(1, 9);

test.beforeEach(async ({ page }) => {
  await resetDatabase();
  await createTimeSlot(startsAt, daysFromNow(1, 10));
  await signUp(page, "Kim Customer", "kim@example.test");
  await bookTimeSlot(startsAt, "kim@example.test");
  await page.context().clearCookies();
  await signUp(page, "Anna Admin", "admin@example.test");
  await makeAdmin("admin@example.test");
  await page.goto("/admin");
});

test("the admin cancels a booking and the customer sees why", async ({ page }) => {
  const upcoming = page.getByRole("region", { name: "Upcoming times" });
  await upcoming.getByText("Cancel booking").click();
  await upcoming.getByLabel("Message to the customer").fill("I'm ill, please book a new time");
  await upcoming.getByRole("button", { name: /^Cancel and tell the customer: Consultation/ }).click();
  await expect(upcoming).toContainText("No upcoming times yet");
  expect(await countBookings()).toBe(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "kim@example.test");
  await page.goto("/book");
  const myBookings = page.getByRole("region", { name: "Your bookings" });
  await expect(myBookings).toContainText("Cancelled by us: Consultation");
  await expect(myBookings).toContainText("I'm ill, please book a new time");
  await expect(myBookings).toContainText("You have no upcoming bookings");
  // The time is gone, not free for the next customer
  await expect(page.getByRole("region", { name: "Free times", exact: true })).toContainText("There are no free times");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("an old page can't cancel the booking of someone who took the time since", async ({ page }) => {
  const upcoming = page.getByRole("region", { name: "Upcoming times" });
  await upcoming.getByText("Cancel booking").click();

  // The page holds the id of a booking that is gone, while the time is booked again
  await upcoming.locator('input[name="bookingId"]').evaluate((field: HTMLInputElement) => (field.value = "99"));
  const answer = page.waitForResponse((response) => response.request().method() === "POST");
  await upcoming.getByRole("button", { name: /^Cancel and tell the customer: Consultation/ }).click();
  expect((await answer).status()).toBe(200);
  await (await answer).finished();

  expect(await countBookings()).toBe(1);
});
