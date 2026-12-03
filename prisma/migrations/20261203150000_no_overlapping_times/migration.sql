-- Two times may never overlap, enforced by the database.
--
-- The admin page already checks for overlaps before it saves a time, but a
-- check in code can't see a time that another request is saving at the same
-- moment. Like Booking.timeSlotId being @unique, the database has the final
-- say: an exclusion constraint refuses a time whose range overlaps one that
-- already exists. Ranges are [start, end), so a time may begin exactly when
-- the previous one ends.
--
-- Prisma's schema language can't express this, so it lives only here.

-- A time must end after it starts, so every range is a real stretch of time
ALTER TABLE "TimeSlot"
ADD CONSTRAINT "TimeSlot_ends_after_start" CHECK ("endsAt" > "startsAt");

ALTER TABLE "TimeSlot"
ADD CONSTRAINT "TimeSlot_no_overlap"
EXCLUDE USING gist (tsrange("startsAt", "endsAt", '[)') WITH &&);
