// Fills the database with demo data for the live demo.
// It EMPTIES the database first, so it only runs with --confirm.
//
// Usage: npm run seed:demo -- --confirm
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "../src/lib/prisma";
import { stockholmTimeToDate } from "../src/lib/time-zone";
import { calculateEnd } from "../src/lib/time-slots";

import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../src/lib/demo";

const users = [
  { name: "Demo Admin", email: DEMO_ACCOUNTS.admin.email, role: "admin" },
  { name: "Demo Customer", email: DEMO_ACCOUNTS.customer.email, role: "customer" },
  { name: "Sara Lind", email: "sara@example.com", role: "customer" },
  { name: "Jonas Berg", email: "jonas@example.com", role: "customer" },
];

// The demo is set up as a career coach's booking site
const services = [
  {
    name: "Intro call",
    description: "A short free call to see if coaching is right for you",
    durationMinutes: 20,
  },
  {
    name: "CV review",
    description: "We go through your CV and LinkedIn profile line by line",
    durationMinutes: 45,
  },
  {
    name: "Interview practice",
    description: "A mock interview for the job you're applying for, with feedback on every answer",
    durationMinutes: 60,
  },
  {
    name: "Career plan",
    description: "Map out where you want to be in a few years and the steps to get there",
    durationMinutes: 90,
  },
];

// Each weekday gets these times, in Stockholm time
const dailySchedule = [
  { time: "09:00", service: "Intro call" },
  { time: "10:00", service: "CV review" },
  { time: "13:00", service: "Interview practice" },
  { time: "15:00", service: "Career plan" },
];

// The next `count` weekdays, starting tomorrow, as "YYYY-MM-DD" in Stockholm
function nextWeekdays(count: number) {
  const format = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const days: string[] = [];
  const day = new Date();

  while (days.length < count) {
    day.setUTCDate(day.getUTCDate() + 1);
    const parts = Object.fromEntries(
      format.formatToParts(day).map((part) => [part.type, part.value]),
    );
    if (parts.weekday !== "Sat" && parts.weekday !== "Sun") {
      days.push(`${parts.year}-${parts.month}-${parts.day}`);
    }
  }
  return days;
}

async function main() {
  if (!process.argv.includes("--confirm")) {
    console.error(
      "This empties the database. Run it with: npm run seed:demo -- --confirm",
    );
    process.exit(1);
  }

  await prisma.$executeRawUnsafe(
    `TRUNCATE "Booking", "TimeSlot", "Service", "session", "account", "verification", "user" RESTART IDENTITY CASCADE`,
  );

  // Users are created the same way Better Auth does it: a user row and a
  // "credential" account row with the hashed password
  const password = await hashPassword(DEMO_PASSWORD);
  const userIds = new Map<string, string>();

  for (const user of users) {
    const id = randomUUID();
    userIds.set(user.email, id);
    await prisma.user.create({
      data: { id, name: user.name, email: user.email, role: user.role },
    });
    await prisma.account.create({
      data: {
        id: randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password,
      },
    });
  }

  const serviceByName = new Map<string, { id: number; durationMinutes: number }>();
  for (const service of services) {
    const created = await prisma.service.create({ data: service });
    serviceByName.set(service.name, created);
  }

  const timeSlotIds: number[] = [];
  for (const date of nextWeekdays(10)) {
    for (const slot of dailySchedule) {
      const service = serviceByName.get(slot.service)!;
      const startsAt = stockholmTimeToDate(date, slot.time);
      const created = await prisma.timeSlot.create({
        data: {
          serviceId: service.id,
          startsAt,
          endsAt: calculateEnd(startsAt, service.durationMinutes),
        },
      });
      timeSlotIds.push(created.id);
    }
  }

  // A few bookings, so the admin page has something to show
  const bookings = [
    {
      slot: 0,
      email: "sara@example.com",
      note: "I'm switching from teaching to UX and don't know where to start",
    },
    { slot: 2, email: "jonas@example.com", note: null },
    {
      slot: 5,
      email: "customer@example.com",
      note: "I have a final interview for a frontend role next week",
    },
  ];
  for (const booking of bookings) {
    await prisma.booking.create({
      data: {
        timeSlotId: timeSlotIds[booking.slot],
        userId: userIds.get(booking.email)!,
        note: booking.note,
      },
    });
  }

  console.log(
    `Demo data created: ${users.length} users, ${services.length} services, ${timeSlotIds.length} times, ${bookings.length} bookings.`,
  );
}

main().finally(() => prisma.$disconnect());
