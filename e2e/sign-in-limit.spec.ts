import { expect, test } from "@playwright/test";
import { resetDatabase } from "./db";
import { password, signUp } from "./helpers";

test.beforeEach(async () => {
  await resetDatabase();
});

async function trySignIn(page: import("@playwright/test").Page, pass: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("kim@example.test");
  await page.getByLabel("Password").fill(pass);
  await page.getByRole("button", { name: "Sign in" }).click();
}

// Sign-in runs as a server action, which Better Auth's own rate limit
// doesn't cover, so without this a password could be guessed forever
test("after 5 wrong passwords the account can't be signed in to for a while", async ({ page }) => {
  await signUp(page, "Kim Customer", "kim@example.test");
  await page.context().clearCookies();

  for (let i = 0; i < 5; i++) {
    await trySignIn(page, "wrong-password");
    await expect(page.locator("form").getByRole("alert")).toHaveText("Invalid email or password");
  }

  // Even the right password is refused now
  await trySignIn(page, password);
  await expect(page.locator("form").getByRole("alert")).toHaveText(
    "Too many failed sign-ins. Try again in 15 minutes.",
  );
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);
});

test("guesses sent at the same moment can't get past the limit", async ({ page }) => {
  await signUp(page, "Kim Customer", "kim@example.test");
  await page.context().clearCookies();

  const [guess] = await Promise.all([
    page.waitForRequest((request) => request.method() === "POST"),
    trySignIn(page, "wrong-password"),
  ]);
  await expect(page.locator("form").getByRole("alert")).toBeVisible();

  // The same request 15 times at once. The first guess above was one of the 5.
  const headers = await guess.allHeaders();
  delete headers["content-length"];
  const answers = await Promise.all(
    Array.from({ length: 15 }, async () => {
      const response = await page.request.post(guess.url(), { headers, data: guess.postDataBuffer()! });
      return response.text();
    }),
  );
  expect(answers.filter((text) => text.includes("Too many failed sign-ins")).length).toBeGreaterThanOrEqual(11);
  expect(answers.filter((text) => text.includes("Invalid email or password")).length).toBeLessThanOrEqual(4);
});

test("a successful sign-in clears earlier wrong passwords", async ({ page }) => {
  await signUp(page, "Kim Customer", "kim@example.test");
  await page.context().clearCookies();

  for (let i = 0; i < 4; i++) {
    await trySignIn(page, "wrong-password");
    await expect(page.locator("form").getByRole("alert")).toBeVisible();
  }
  await trySignIn(page, password);
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.context().clearCookies();

  for (let i = 0; i < 4; i++) {
    await trySignIn(page, "wrong-password");
    await expect(page.locator("form").getByRole("alert")).toHaveText("Invalid email or password");
  }
});
