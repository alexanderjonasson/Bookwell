import { describe, expect, it } from "vitest";
import { maxNoteLength, parseBooking, parseId, pathAfterSignIn } from "./bookings";

describe("parseId", () => {
  it("reads an id", () => {
    expect(parseId("12")).toBe(12);
    expect(parseId("2147483647")).toBe(2147483647);
  });

  it("gives null for anything the database can't have as an id", () => {
    for (const value of [null, "", "0", "-3", "1.5", "abc", "2147483648", "999999999999"]) {
      expect(parseId(value)).toBeNull();
    }
  });
});

describe("pathAfterSignIn", () => {
  it("goes back to the picked time", () => {
    expect(pathAfterSignIn("12")).toBe("/book/12");
  });

  it("goes to the booking page for anything that is not an id", () => {
    for (const time of [null, "", "0", "-3", "1.5", "99999999999", "//evil.example", "https://evil.example", "/admin"]) {
      expect(pathAfterSignIn(time)).toBe("/book");
    }
  });
});

describe("parseBooking", () => {
  it("turns the form values into a time id and a message", () => {
    expect(
      parseBooking({ timeSlotId: "7", note: "  I want to talk about my website " }),
    ).toEqual({
      success: true,
      data: { timeSlotId: 7, note: "I want to talk about my website" },
    });
  });

  it("rejects an id too large for the database", () => {
    expect(parseBooking({ timeSlotId: "999999999999", note: "" })).toEqual({
      success: false,
      error: "Something went wrong, try again",
    });
  });

  it("saves an empty message as no message", () => {
    expect(parseBooking({ timeSlotId: "7", note: "   " })).toEqual({
      success: true,
      data: { timeSlotId: 7, note: null },
    });
  });

  it("accepts a message of exactly the max length", () => {
    const note = "a".repeat(maxNoteLength);

    expect(parseBooking({ timeSlotId: "7", note }).success).toBe(true);
  });

  it("rejects a message that is too long", () => {
    const note = "a".repeat(maxNoteLength + 1);

    expect(parseBooking({ timeSlotId: "7", note })).toEqual({
      success: false,
      error: "The message can be at most 500 characters",
    });
  });

  it("rejects a time id that is not a whole positive number", () => {
    for (const timeSlotId of ["", "abc", "1.5", "-3"]) {
      expect(parseBooking({ timeSlotId, note: "" })).toEqual({
        success: false,
        error: "Something went wrong, try again",
      });
    }
  });
});
