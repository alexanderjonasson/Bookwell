import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { isOverlappingTimeError, NO_OVERLAP_CONSTRAINT } from "./db-errors";

function prismaError(code: string, meta?: Record<string, unknown>) {
  return new Prisma.PrismaClientKnownRequestError("Database error", {
    code,
    clientVersion: "test",
    meta,
  });
}

describe("isOverlappingTimeError", () => {
  it("recognises the database's overlap rule", () => {
    // The shape Prisma gives when the exclusion constraint refuses a time
    const error = prismaError("P2039", {
      modelName: "TimeSlot",
      driverAdapterError: {
        cause: {
          code: "23P01",
          message: `conflicting key value violates exclusion constraint "${NO_OVERLAP_CONSTRAINT}"`,
        },
      },
    });
    expect(isOverlappingTimeError(error)).toBe(true);
  });

  it("recognises two times that start at the same moment", () => {
    expect(isOverlappingTimeError(prismaError("P2002", { target: ["startsAt"] }))).toBe(true);
  });

  it("does not hide other database errors", () => {
    expect(isOverlappingTimeError(prismaError("P2003", { field_name: "serviceId" }))).toBe(false);
    expect(isOverlappingTimeError(prismaError("P2039", { message: "some other constraint" }))).toBe(false);
    expect(isOverlappingTimeError(new Error(NO_OVERLAP_CONSTRAINT))).toBe(false);
    expect(isOverlappingTimeError(null)).toBe(false);
  });
});
