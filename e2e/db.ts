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
    `TRUNCATE "Booking", "TimeSlot", "Service", "session", "account", "verification", "user", "SignInFailure" RESTART IDENTITY CASCADE`,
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

// Books the time that starts at `startsAt` for the user with this email
export async function bookTimeSlot(startsAt: Date, email: string, note: string | null = null) {
  await query(
    `INSERT INTO "Booking" ("timeSlotId", "userId", "note")
     SELECT t."id", u."id", $3 FROM "TimeSlot" t, "user" u
     WHERE t."startsAt" = $1 AND u.email = $2`,
    [utc(startsAt), email, note],
  );
}
