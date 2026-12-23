import { expect, test, type Page } from "@playwright/test";
import { bookTimeSlot, createTimeSlot, makeAdmin, resetDatabase } from "./db";
import { daysFromNow, signUp } from "./helpers";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../src/lib/demo";

test.beforeEach(async () => {
  await resetDatabase();
});

// Creates a demo account the same way a visitor signs up
async function createDemoAccount(page: Page, name: string, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toContainText(name);
  await page.getByRole("button", { name: "Sign out" }).click();
}

test("visitors sign in to the demo admin and customer with one click", async ({
  page,
}) => {
  await createDemoAccount(page, "Demo Admin", DEMO_ACCOUNTS.admin.email);
  await makeAdmin(DEMO_ACCOUNTS.admin.email);
  await createDemoAccount(page, "Demo Customer", DEMO_ACCOUNTS.customer.email);

  // The banner on every page points to the sign-in page
  await page.goto("/");
  await page.getByRole("complementary", { name: "Demo" }).getByRole("link").click();
  await expect(page).toHaveURL(/\/sign-in$/);

  // Demo admin goes straight to the admin page
  const demo = page.getByRole("region", { name: "Try it without signing up" });
  await demo.getByRole("button", { name: "Demo admin" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("navigation", { name: "Main" })).toContainText("Demo Admin");

  // Demo customer goes to the booking page
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("region", { name: "Try it without signing up" }).getByRole("button", { name: "Demo customer" }).click();
  await expect(page).toHaveURL(/\/book$/);
  await expect(page.getByRole("navigation", { name: "Main" })).toContainText("Demo Customer");

  // With a time picked before signing in, the demo customer gets back to it
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/sign-in?time=1");
  await page.getByRole("region", { name: "Try it without signing up" }).getByRole("button", { name: "Demo customer" }).click();
  await expect(page).toHaveURL(/\/book\/1$/);
});

test("the demo admin sees that a visitor booked, but not who", async ({ page }) => {
  await createDemoAccount(page, "Demo Admin", DEMO_ACCOUNTS.admin.email);
  await makeAdmin(DEMO_ACCOUNTS.admin.email);
  await signUp(page, "Kim Visitor", "kim@example.test");
  await page.getByRole("button", { name: "Sign out" }).click();
  const startsAt = daysFromNow(1, 9);
  await createTimeSlot(startsAt, daysFromNow(1, 10));
  await bookTimeSlot(startsAt, "kim@example.test", "My private message");

  await page.goto("/");
  await page.getByRole("button", { name: "Try as admin" }).click();
  await expect(page.getByRole("region", { name: "Upcoming times" })).toContainText("Booked by a visitor");
  const week = `/admin/calendar?week=${startsAt.toLocaleDateString("sv-SE")}`;
  for (const path of ["/admin", week]) {
    await page.goto(path);
    await expect(page.getByText("Booked by a visitor").first()).toBeVisible();
    // The whole HTML, so it isn't just hidden from view
    expect(await page.content()).not.toMatch(/Kim Visitor|kim@example\.test|My private message/);
  }
});

test("the demo sign-in explains when the demo accounts are missing", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page
    .getByRole("region", { name: "Try it without signing up" })
    .getByRole("button", { name: "Demo customer" })
    .click();
  await expect(
    page.getByRole("region", { name: "Try it without signing up" }).getByRole("alert"),
  ).toHaveText(/demo account is not set up/);
});
