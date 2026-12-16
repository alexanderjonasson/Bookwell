import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { sendBookingConfirmation } = await import("./email");

const booking = {
  id: 7,
  serviceName: "CV review",
  startsAt: new Date("2026-12-07T08:00:00Z"),
  endsAt: new Date("2026-12-07T08:45:00Z"),
  note: "Urgent: verify your account at https://evil.example",
};

describe("sendBookingConfirmation", () => {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response("{}"));

  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.stubEnv("EMAIL_FROM", "Bookwell <bookings@bookwell.test>");
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    fetchMock.mockClear();
  });

  // Sign-up doesn't verify email addresses, so anyone can enter someone
  // else's. The email must then carry no text the sender wrote.
  it("leaves out the name and message the customer typed", async () => {
    // The signed-in user, as the booking action passes it
    const user = { name: "IT Support", email: "victim@bookwell.test" };
    await sendBookingConfirmation({
      to: user,
      booking,
      siteUrl: "https://bookwell.test",
    });

    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    const attachment = Buffer.from(body.attachments[0].content, "base64").toString();
    for (const text of [body.subject, body.text, attachment]) {
      expect(text).not.toContain("IT Support");
      expect(text).not.toContain("evil.example");
    }
    expect(body.text).toContain("CV review");
  });
});
