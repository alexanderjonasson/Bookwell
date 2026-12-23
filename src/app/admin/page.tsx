import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/dal";
import { canSeeCustomer } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { formatTimeSlot } from "@/lib/format";
import { AdminNav } from "@/components/AdminNav";
import { TimeSlotForm } from "@/components/TimeSlotForm";
import { maxNoteLength } from "@/lib/bookings";
import { buttonDanger, card, focusRing, input, label, link, mutedText } from "@/lib/ui";
import { cancelBookedTime, deleteTimeSlot } from "./actions";

export const metadata: Metadata = { title: "Admin" };

async function AdminContent() {
  await connection();
  const session = await requireAdmin();

  const [services, timeSlots] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      select: { id: true, name: true, durationMinutes: true },
      orderBy: { name: "asc" },
    }),
    prisma.timeSlot.findMany({
      where: { startsAt: { gte: new Date() } },
      include: {
        service: { select: { name: true, isActive: true } },
        booking: { include: { user: { select: { name: true, email: true } } } },
      },
      orderBy: { startsAt: "asc" },
    }),
  ]);

  const bookedCount = timeSlots.filter((slot) => slot.booking).length;

  return (
    <>
      <p className={`mb-6 ${mutedText}`}>
        Welcome, {session.user.name}. {bookedCount} of {timeSlots.length}{" "}
        upcoming times are booked.
      </p>

      <div className="grid gap-6 lg:grid-cols-[24rem_1fr] lg:items-start">
        <section aria-labelledby="add-time" className={card}>
          <h2 id="add-time" className="text-lg font-semibold">
            Add an available time
          </h2>
          <p className={`mt-1 mb-4 text-sm ${mutedText}`}>
            The end time is set by the length of the service.
          </p>
          {services.length === 0 ?
            <p>
              You need a service first.{" "}
              <Link href="/admin/services" className={link}>
                Add a service
              </Link>
            </p>
          : <TimeSlotForm services={services} />}
        </section>

        <section aria-labelledby="upcoming-times" className={card}>
          <h2 id="upcoming-times" className="mb-4 text-lg font-semibold">
            Upcoming times
          </h2>

          {timeSlots.length === 0 ?
            <p className={mutedText}>No upcoming times yet.</p>
          : <ul className="divide-y divide-line">
              {timeSlots.map((slot) => {
                const time = formatTimeSlot(slot.startsAt, slot.endsAt);
                const showCustomer = slot.booking && canSeeCustomer(session.user.email, slot.booking.user.email);
                return (
                  <li
                    key={slot.id}
                    className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {slot.service.name}
                        {!slot.service.isActive && " (removed service)"}
                      </p>
                      <p className={`text-sm ${mutedText}`}>{time}</p>
                      <p className={`text-sm ${mutedText}`}>
                        {!slot.booking ?
                          "Available"
                        : showCustomer ?
                          `Booked by ${slot.booking.user.name} (${slot.booking.user.email})`
                        : "Booked by a visitor (details hidden in the demo)"}
                      </p>
                      {showCustomer && slot.booking?.note && (
                        <p className="mt-1 text-sm">
                          Message: {slot.booking.note}
                        </p>
                      )}
                      {slot.booking && (
                        <details className="mt-2">
                          <summary className={`w-fit cursor-pointer rounded-sm text-sm font-semibold text-danger ${focusRing}`}>
                            Cancel booking
                          </summary>
                          <form action={cancelBookedTime} className="mt-3 space-y-3">
                            <input type="hidden" name="bookingId" value={slot.booking.id} />
                            <label className="block">
                              <span className={label}>Message to the customer (optional)</span>
                              <textarea name="message" rows={2} maxLength={maxNoteLength} className={input} />
                            </label>
                            <p className={`text-sm ${mutedText}`}>
                              The customer sees this under Your bookings. The time is removed.
                            </p>
                            <button
                              type="submit"
                              aria-label={`Cancel and tell the customer: ${slot.service.name} ${time}`}
                              className={buttonDanger}>
                              Cancel and tell the customer
                            </button>
                          </form>
                        </details>
                      )}
                    </div>
                    {/* A booked time is cancelled instead, so the customer is told */}
                    {!slot.booking && (
                      <form action={deleteTimeSlot}>
                        <input type="hidden" name="id" value={slot.id} />
                        <button
                          type="submit"
                          aria-label={`Delete ${slot.service.name} ${time}`}
                          className={buttonDanger}>
                          Delete
                        </button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          }
        </section>
      </div>
    </>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-4xl">Admin</h1>
      <AdminNav current="/admin" />
      <Suspense fallback={<p className={`mt-2 ${mutedText}`}>Loading...</p>}>
        <AdminContent />
      </Suspense>
    </main>
  );
}
