import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { createService, createTimeSlot, makeAdmin, resetDatabase } from "./db";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../src/lib/demo";

test.beforeEach(async () => {
  await resetDatabase();
});

test("the landing page explains Bookwell and leads to the booking page", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "An appointment book your customers can write in" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "How it's built" })).toHaveAttribute(
    "href",
    "https://github.com/alexanderjonasson/Bookwell",
  );

  await expect(page.getByRole("region", { name: "Next free times" })).toBeVisible();
  await page.getByRole("link", { name: "All times" }).click();
  await expect(page).toHaveURL("/book");
  await expect(page.getByRole("region", { name: "Free times", exact: true })).toBeVisible();
});

test("the book lists the services and writes in the next free times", async ({ page }) => {
  const serviceId = await createService("CV review", 45);
  const startsAt = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  startsAt.setUTCHours(9, 0, 0, 0);
  await createTimeSlot(startsAt, new Date(startsAt.getTime() + 45 * 60 * 1000), serviceId);

  // React reports it here if the server's HTML differs from the browser's
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto("/");
  const services = page.getByRole("region", { name: "On offer" });
  await expect(services).toContainText("CV review");
  await expect(services).toContainText("45 min");
  await expect(
    page.getByRole("region", { name: "Next free times" }).getByRole("link", { name: /^Book CV review/ }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("the logo leads back to the landing page", async ({ page }) => {
  await page.goto("/book");
  await page.getByRole("link", { name: "Bookwell" }).first().click();
  await expect(page).toHaveURL("/");
});

test("the demo buttons on the landing page sign in with one click", async ({ page }) => {
  // The demo accounts, created the way a visitor signs up
  for (const [name, email] of [
    ["Demo Admin", DEMO_ACCOUNTS.admin.email],
    ["Demo Customer", DEMO_ACCOUNTS.customer.email],
  ]) {
    await page.goto("/sign-up");
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(DEMO_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
  }
  await makeAdmin(DEMO_ACCOUNTS.admin.email);

  await page.goto("/");
  await page.getByRole("button", { name: "Try as admin" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/");
  await page.getByRole("button", { name: "Try as customer" }).click();
  await expect(page).toHaveURL(/\/book$/);
  await expect(page.getByRole("navigation", { name: "Main" })).toContainText("Demo Customer");
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`the landing page has no accessibility problems in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
