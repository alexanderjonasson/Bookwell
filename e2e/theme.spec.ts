import { expect, test } from "@playwright/test";

const html = (page: import("@playwright/test").Page) => page.locator("html");

test("the theme follows the system setting until the visitor picks one", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/sign-in");
  await expect(html(page)).toHaveClass(/\bdark\b/);

  await page.emulateMedia({ colorScheme: "light" });
  await expect(html(page)).not.toHaveClass(/\bdark\b/);
});

test("the theme button switches and remembers the choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/sign-in");

  const toggle = page.getByRole("button", { name: "Dark mode" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(html(page)).toHaveClass(/\bdark\b/);

  // The choice is kept on the next page and after a reload, even though
  // the system is still in light mode
  await page.goto("/sign-up");
  await expect(html(page)).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(page.getByRole("button", { name: "Dark mode" })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(html(page)).not.toHaveClass(/\bdark\b/);
});
