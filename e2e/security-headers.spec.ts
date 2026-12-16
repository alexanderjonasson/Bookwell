import { expect, test } from "@playwright/test";

// No other site may show Bookwell in a frame (clickjacking), and browsers
// must not guess file types or send full addresses to other sites.
for (const path of ["/", "/sign-in", "/api/auth/get-session"]) {
  test(`${path} sends the security headers`, async ({ request }) => {
    const response = await request.get(path);
    const headers = response.headers();

    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });
}
