import { expect, test, type Page } from "@playwright/test";
import { bookTimeSlot, countBookings, createService, createTimeSlot, resetDatabase } from "./db";
import { daysFromNow, password, signUp } from "./helpers";

test.beforeEach(async () => {
  await resetDatabase();
});

async function trySignUp(page: Page, name: string, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
}

test("one address can create 5 accounts an hour, and another address still can", async ({ page, browser }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "203.0.113.7" });
  for (let i = 0; i < 5; i++) {
    await signUp(page, `Visitor ${i}`, `visitor${i}@example.test`);
    await page.context().clearCookies();
  }
  await trySignUp(page, "One Toomany", "toomany@example.test");
  await expect(page.locator("form").getByRole("alert")).toHaveText(
    "Too many new accounts from your network. Try again in an hour.",
  );

  const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.8" } });
  await signUp(await other.newPage(), "Bo Customer", "bo@example.test");
  await other.close();
});

test("a name can't be longer than 100 characters, even past the form's own limit", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Name").evaluate((field) => field.removeAttribute("maxlength"));
  await page.getByLabel("Name").fill("a".repeat(101));
  await page.getByLabel("Email").fill("kim@example.test");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText("Enter a name of at most 100 characters");
});

test("a customer can have 10 upcoming bookings", async ({ page }) => {
  const serviceId = await createService();
  await signUp(page, "Kim Customer", "kim@example.test");
  for (let day = 1; day <= 11; day++) {
    await createTimeSlot(daysFromNow(day, 9), daysFromNow(day, 10), serviceId);
    if (day <= 10) await bookTimeSlot(daysFromNow(day, 9), "kim@example.test");
  }

  await page.goto("/book/11");
  await page.getByLabel("Message").fill("One more");
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "You already have 10 upcoming bookings. Cancel one to book another.",
  );
  await expect(page.getByLabel("Message")).toHaveValue("One more");
  expect(await countBookings()).toBe(10);
});
