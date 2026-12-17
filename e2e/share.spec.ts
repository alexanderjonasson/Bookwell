import { expect, test } from "@playwright/test";

test("a shared link has a title, a description, an icon and a preview image", async ({ page, request }) => {
  await page.goto("/sign-in");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /small businesses/);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /icon\.svg/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  const response = await request.get(new URL(image!).pathname + new URL(image!).search);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toBe("image/png");
});
