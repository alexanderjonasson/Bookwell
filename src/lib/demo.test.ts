import { afterEach, describe, expect, it, vi } from "vitest";
import { isDemoAccount, isDemoMode } from "./demo";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isDemoMode", () => {
  it("is on only when DEMO_MODE is exactly true", () => {
    vi.stubEnv("DEMO_MODE", "true");
    expect(isDemoMode()).toBe(true);

    for (const value of ["", "false", "TRUE", "1"]) {
      vi.stubEnv("DEMO_MODE", value);
      expect(isDemoMode()).toBe(false);
    }
  });
});

describe("isDemoAccount", () => {
  it("knows the two demo accounts and nothing else", () => {
    expect(isDemoAccount("admin")).toBe(true);
    expect(isDemoAccount("customer")).toBe(true);

    for (const value of ["sara", "toString", "__proto__", "", null, 1]) {
      expect(isDemoAccount(value)).toBe(false);
    }
  });
});
