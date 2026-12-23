// Small helpers that talk straight to the test database,
// to set up data before a test and clean up between tests.
import { Client } from "pg";
import { testDatabaseUrl } from "./test-env";

async function query(sql: string, params: unknown[] = []) {
  const client = new Client({ connectionString: testDatabaseUrl });
  await client.connect();
  try {
    return await client.query(sql, params);
  } finally {
    await client.end();
  }
}

// The columns are TIMESTAMP without a time zone, and Prisma stores UTC in
// them. pg would send a Date in the computer's local time instead, which
// puts every time an hour or two off on a computer in Sweden (but not in CI,
// which runs in UTC). So dates are sent as UTC text.
function utc(date: Date) {
  return date.toISOString().replace("Z", "");
}

// Empties every table, so each test starts from scratch
export async function resetDatabase() {
  await query(
    `TRUNCATE "Booking", "TimeSlot", "Service", "session", "account", "verification", "user", "SignInFailure", "AccountCreation" RESTART IDENTITY CASCADE`,
  );
}

// Returns the id of the new service
export async function createService(
  name = "Consultation",
  durationMinutes = 60,
  description: string | null = null,
): Promise<number> {
  const result = await query(
    `INSERT INTO "Service" ("name", "durationMinutes", "description") VALUES ($1, $2, $3) RETURNING "id"`,
    [name, durationMinutes, description],
  );
  return result.rows[0].id;
}

// Creates a time for the given service, or for a new "Consultation" service
export async function createTimeSlot(
  startsAt: Date,
  endsAt: Date,
  serviceId?: number,
) {
  const id = serviceId ?? (await createService());
  await query(
    `INSERT INTO "TimeSlot" ("startsAt", "endsAt", "serviceId") VALUES ($1, $2, $3)`,
    [utc(startsAt), utc(endsAt), id],
  );
}

export async function removeService(id: number) {
  await query(`UPDATE "Service" SET "isActive" = false WHERE "id" = $1`, [id]);
}

export async function makeAdmin(email: string) {
  await query(`UPDATE "user" SET role = 'admin' WHERE email = $1`, [email]);
}

const insertBooking = `INSERT INTO "Booking" ("timeSlotId", "userId", "note")
     SELECT t."id", u."id", $3 FROM "TimeSlot" t, "user" u
     WHERE t."startsAt" = $1 AND u.email = $2`;

// Books the time that starts at `startsAt` for the user with this email
export async function bookTimeSlot(startsAt: Date, email: string, note: string | null = null) {
  await query(insertBooking, [utc(startsAt), email, note]);
}

// Moves every time a week back, as if the page had been open since then
export async function moveTimesToLastWeek() {
  await query(
    `UPDATE "TimeSlot" SET "startsAt" = "startsAt" - interval '7 days', "endsAt" = "endsAt" - interval '7 days'`,
  );
}

export async function countBookings(): Promise<number> {
  const { rows } = await query(`SELECT count(*)::int AS count FROM "Booking"`);
  return rows[0].count;
}

// Starts a booking but doesn't save it yet, like a customer whose request is
// still running. Returns a function that waits until something else in the
// database is held up by it, and then saves it.
export async function startBooking(startsAt: Date, email: string) {
  const client = new Client({ connectionString: testDatabaseUrl });
  await client.connect();
  await client.query("BEGIN");
  await client.query(insertBooking, [utc(startsAt), email, null]);
  return async () => {
    for (let tries = 0; tries < 50; tries++) {
      const { rows } = await query(
        `SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`,
      );
      if (rows.length > 0) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    await client.query("COMMIT");
    await client.end();
  };
}
