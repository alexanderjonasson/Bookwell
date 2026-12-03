import { describe, expect, it } from "vitest";
import { isAllowedAuthPath } from "./auth-paths";

describe("isAllowedAuthPath", () => {
  it("allows the endpoints the app uses", () => {
    for (const path of ["/sign-up/email", "/sign-in/email", "/sign-out", "/get-session"]) {
      expect(isAllowedAuthPath(path)).toBe(true);
    }
  });

  it("blocks endpoints that change an account", () => {
    for (const path of [
      "/change-password",
      "/change-email",
      "/update-user",
      "/delete-user",
      "/request-password-reset",
      "/reset-password",
      "/revoke-sessions",
    ]) {
      expect(isAllowedAuthPath(path)).toBe(false);
    }
  });

  it("blocks anything it does not know, including look-alikes", () => {
    expect(isAllowedAuthPath("/sign-in/social")).toBe(false);
    expect(isAllowedAuthPath("/sign-in/email/")).toBe(false);
    expect(isAllowedAuthPath("")).toBe(false);
  });
});
