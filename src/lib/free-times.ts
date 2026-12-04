import { prisma } from "./prisma";

// Upcoming times that nobody has booked yet, for services that are offered.
// Used by the booking page and the preview on the start page.
export function findFreeTimes(take?: number) {
  return prisma.timeSlot.findMany({
    where: {
      startsAt: { gte: new Date() },
      booking: { is: null },
      service: { isActive: true },
    },
    include: { service: true },
    orderBy: { startsAt: "asc" },
    take,
  });
}

