import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { parseId } from "@/lib/bookings";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatTimeSlot } from "@/lib/format";
import { formatDuration } from "@/lib/services";
import { ConfirmBookingForm } from "@/components/ConfirmBookingForm";
import { card, link, mutedText } from "@/lib/ui";

export const metadata: Metadata = { title: "Confirm booking" };

async function BookingContent({
  params,
}: {
  params: PageProps<"/book/[timeSlotId]">["params"];
}) {
  await connection();
  const { timeSlotId } = await params;
  const id = parseId(timeSlotId);
  await requireUser(`/sign-in?time=${id}`);

  // Only a time that is still free, in the future and for an offered
  // service can be booked
  const timeSlot =
    id !== null ?
      await prisma.timeSlot.findFirst({
        where: {
          id,
          startsAt: { gt: new Date() },
          booking: { is: null },
          service: { isActive: true },
        },
        include: { service: true },
      })
    : null;

  if (!timeSlot) {
    return (
      <div className={card}>
        <h1 className="font-serif text-2xl">
          This time is no longer available
        </h1>
        <p className={`mt-2 ${mutedText}`}>
          Someone may have booked it, or it has been removed.{" "}
          <Link href="/book" className={link}>
            See the available times
          </Link>
        </p>
      </div>
    );
  }

  const { service } = timeSlot;

  return (
    <>
      <ol aria-label="Booking steps" className="mb-5 flex items-center gap-2 text-sm">
        {["Service", "Time", "Confirm"].map((step, i) => (
          <li key={step} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="h-px w-6 bg-line-strong" />}
            <span
              aria-hidden="true"
              className={`grid size-6 place-items-center rounded-full text-xs font-semibold ${
                i < 2 ? "bg-brand-soft text-brand-ink" : "bg-brand text-on-brand"
              }`}>
              {i < 2 ? "✓" : i + 1}
            </span>
            <span className={i < 2 ? mutedText : "font-semibold"} aria-current={i === 2 ? "step" : undefined}>
              {step}
              {i < 2 && <span className="sr-only">, done</span>}
            </span>
          </li>
        ))}
      </ol>
    <div className={`rise ${card}`}>
      <p className={`text-sm font-medium ${mutedText}`}>Confirm your booking</p>
      <h1 className="font-serif mt-1 text-2xl">{service.name}</h1>

      <dl className="mt-5 grid gap-4 border-y border-line py-4 text-sm sm:grid-cols-2">
        <div>
          <dt className={mutedText}>When</dt>
          <dd className="font-semibold tabular-nums">
            {formatTimeSlot(timeSlot.startsAt, timeSlot.endsAt)}
          </dd>
        </div>
        <div>
          <dt className={mutedText}>Length</dt>
          <dd className="font-medium">
            {formatDuration(service.durationMinutes)}
          </dd>
        </div>
        {service.description && (
          <div className="sm:col-span-2">
            <dt className={mutedText}>About</dt>
            <dd>{service.description}</dd>
          </div>
        )}
      </dl>

      <div className="mt-6">
        <ConfirmBookingForm timeSlotId={timeSlot.id} />
      </div>
    </div>
    </>
  );
}

export default function BookPage({ params }: PageProps<"/book/[timeSlotId]">) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-12">
      {/* params is only known when the page is requested, so it is read
          inside Suspense */}
      <Suspense fallback={<p className={mutedText}>Loading...</p>}>
        <BookingContent params={params} />
      </Suspense>
    </main>
  );
}
