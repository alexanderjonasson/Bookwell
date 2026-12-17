import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { bookTimeSlot, createService, createTimeSlot, makeAdmin, resetDatabase } from "./db";
import { signIn, signUp } from "./helpers";
import { stockholmTimeToDate } from "../src/lib/time-zone";

// A fixed week far ahead (week 2 of 2030, Monday 7 January), so the test
// doesn't depend on today's date
const WEEK = "2030-01-07";
const at = (day: string, time: string) => stockholmTimeToDate(day, time);

async function setUp(page: Page) {
  await signUp(page, "Kim Customer", "kim@example.test");
  await page.getByRole("button", { name: "Sign out" }).click();
  await signUp(page, "Anna Admin", "admin@example.test");
  await makeAdmin("admin@example.test");
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "admin@example.test");

  const consultation = await createService("Consultation", 45);
  const workshop = await createService("Workshop", 120);
  await createTimeSlot(at("2030-01-07", "09:00"), at("2030-01-07", "09:45"), consultation);
  await createTimeSlot(at("2030-01-09", "13:00"), at("2030-01-09", "15:00"), workshop);
  await bookTimeSlot(at("2030-01-07", "09:00"), "kim@example.test");
}

test.beforeEach(async () => {
  await resetDatabase();
});

test("the admin sees the week's times by day, and who booked them", async ({ page }) => {
  await setUp(page);
  await page.goto(`/admin/calendar?week=2030-01-09`); // any day of the week works

  await expect(page.getByRole("heading", { name: "Week 2" })).toBeVisible();
  await expect(page.getByText("1 of 2 times booked")).toBeVisible();

  const monday = page.getByRole("region", { name: "Monday 7 January" });
  await expect(monday).toContainText("09:00–09:45");
  await expect(monday).toContainText("Consultation");
  await expect(monday).toContainText("Booked by Kim Customer");

  const wednesday = page.getByRole("region", { name: "Wednesday 9 January" });
  await expect(wednesday).toContainText("13:00–15:00");
  await expect(wednesday).toContainText("Available");

  // The other days are empty
  await expect(page.getByRole("region", { name: "Tuesday 8 January" })).toContainText("No times");

  // Next week has nothing yet, and the way back works
  await page.getByRole("navigation", { name: "Weeks" }).getByRole("link", { name: /Next week/ }).click();
  await expect(page.getByRole("heading", { name: "Week 3" })).toBeVisible();
  await expect(page.getByText("No times this week")).toBeVisible();
  await page.getByRole("navigation", { name: "Weeks" }).getByRole("link", { name: /Previous week/ }).click();
  await expect(page.getByText("1 of 2 times booked")).toBeVisible();
});

test("the calendar is reached from the admin tabs", async ({ page }) => {
  await setUp(page);
  await page.goto("/admin");
  await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Calendar" }).click();
  await expect(page).toHaveURL(/\/admin\/calendar$/);
  await expect(
    page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Calendar" }),
  ).toHaveAttribute("aria-current", "page");
});

test("a customer cannot open the calendar", async ({ page }) => {
  await signUp(page, "Kim Customer", "kim@example.test");
  await page.goto(`/admin/calendar?week=${WEEK}`);
  await expect(page).toHaveURL(/\/book$/);
});

test("on a phone, the calendar and the customer's bookings fit the screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setUp(page);
  const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth);

  await page.goto(`/admin/calendar?week=${WEEK}`);
  await expect(page.getByText("1 of 2 times booked")).toBeVisible();
  expect(await pageWidth()).toBeLessThanOrEqual(390);

  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "kim@example.test");
  await page.goto("/book");
  const time = page.getByRole("region", { name: "Your bookings" }).getByText("09:00–09:45");
  await expect(time).toBeVisible();
  expect(await pageWidth()).toBeLessThanOrEqual(390);
  // The booking's date and time stay on one line instead of one word per line
  expect((await time.boundingBox())!.height).toBeLessThan(30);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`the calendar has no accessibility problems in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await setUp(page);
    await page.goto(`/admin/calendar?week=${WEEK}`);
    await expect(page.getByText("1 of 2 times booked")).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
