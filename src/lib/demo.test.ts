import { afterEach, describe, expect, it, vi } from "vitest";
import { canSeeCustomer, isDemoAccount, isDemoMode } from "./demo";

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

describe("canSeeCustomer", () => {
  it("hides visitors from the shared demo admin, but not the example customers", () => {
    vi.stubEnv("DEMO_MODE", "true");
    expect(canSeeCustomer("admin@example.com", "visitor@gmail.com")).toBe(false);
    expect(canSeeCustomer("admin@example.com", "sara@example.com")).toBe(true);
    // An admin account that isn't shared sees everyone
    expect(canSeeCustomer("owner@bookwell.test", "visitor@gmail.com")).toBe(true);
  });

  it("hides nobody outside the live demo", () => {
    vi.stubEnv("DEMO_MODE", "false");
    expect(canSeeCustomer("admin@example.com", "visitor@gmail.com")).toBe(true);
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
