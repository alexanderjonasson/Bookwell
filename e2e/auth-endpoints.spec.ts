import { expect, test } from "@playwright/test";
import { resetDatabase } from "./db";
import { password, signIn, signUp } from "./helpers";
import { baseURL } from "./test-env";

test.beforeEach(async () => {
  await resetDatabase();
});

// The live demo shares its accounts with every visitor, so nobody may be
// able to change an account by calling Better Auth's endpoints directly.
test("account-changing auth endpoints are closed, even when signed in", async ({
  page,
}) => {
  await signUp(page, "Kim Customer", "kim@example.test");

  // page.request sends the session cookie, like a signed-in visitor would.
  // The Origin header is what the app itself would send, so the request
  // passes Better Auth's CSRF check. The route has no POST at all (405).
  const attempts = {
    "change-password": { currentPassword: password, newPassword: "a-new-password-123" },
    "change-email": { newEmail: "someone-else@example.test" },
    "update-user": { name: "Taken over" },
    "delete-user": { password },
    "request-password-reset": { email: "kim@example.test" },
    // Would skip the limit on wrong passwords, which sits in the server action
    "sign-in/email": { email: "kim@example.test", password },
    "sign-up/email": { name: "Bot", email: "bot@example.test", password },
  };
  for (const [path, body] of Object.entries(attempts)) {
    const response = await page.request.post(`/api/auth/${path}`, {
      data: body,
      headers: { Origin: baseURL },
    });
    expect(response.status(), path).toBe(405);
  }

  // Nothing changed: the same name is shown and the old password still works
  await page.goto("/");
  await expect(page.getByRole("navigation")).toContainText("Kim Customer");
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "kim@example.test");
});

test("the endpoints the app uses still answer", async ({ page }) => {
  const session = await page.request.get("/api/auth/get-session");
  expect(session.status()).toBe(200);
});
