# Bookwell

[![CI](https://github.com/alexanderjonasson/Bookwell/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderjonasson/Bookwell/actions/workflows/ci.yml)

Online booking for small businesses. Customers pick a time and book it, the business manages services and opening times and gets a week calendar of who's coming.

**[Live demo](https://bookwell-zeta.vercel.app)**: press *Try as customer* or *Try as admin*, no sign-up needed. The data resets every night.

<p align="center">
  <img src="docs/booking-flow.gif" alt="A customer goes from the start page to the available times, books a consultation with a message and gets a confirmation" width="80%" />
</p>

<p>
  <img src="docs/booking.png" alt="A customer's booking page: their bookings, a list of services to choose from, and a week of days with the free times of the chosen day" width="49%" />
  <img src="docs/calendar.png" alt="The admin's week calendar with booked and free times" width="49%" />
</p>

## What it does

Customers sign up and book in three steps, the way booking sites work: choose a service, pick a day and a time, and confirm with an optional message. They can get a confirmation email with a calendar file (once an email provider is set up), add any booking to their calendar, and can cancel their own bookings from the same page. Admins add services and times, see who booked what, cancel a booking with a message to the customer, and get a week calendar that turns into plain lists on a phone. There's a light and a dark theme, and everything works with a keyboard and a screen reader. The live demo is set up as a career coach's booking site: intro calls, CV reviews, interview practice and career planning.

Next.js 16 (Server Components and Server Actions), TypeScript, PostgreSQL with Prisma, Better Auth, Zod and Tailwind. Tested with Vitest, Playwright and axe-core, deployed on Vercel with a Neon database.

```mermaid
flowchart LR
  browser["Browser"] -->|pages and Server Actions| next["Next.js on Vercel"]
  next --> dal["Data access layer<br/>(who is signed in, which role)"]
  dal --> db[("PostgreSQL on Neon<br/>unique booking per time,<br/>no overlapping times")]
  next -.->|"after() the booking is saved"| resend["Resend<br/>confirmation + .ics"]
  cron["Nightly GitHub Action"] -->|reset the demo| db
```

## The interesting parts

**Double bookings.** Checking "is this time free?" before saving isn't enough when two people press *Book* at the same moment. `Booking.timeSlotId` is unique in the database, so the database decides, and the slower request gets "Sorry, someone just booked this time" instead of a crash. An end-to-end test has two customers open the same time and checks that the second one is told.

**Overlapping times.** Same idea for the admin side: a PostgreSQL exclusion constraint on the time range (`tsrange`) means two times can never overlap, even if the check in the form is bypassed.

**Time zones.** Vercel runs in UTC, so leaving times to the server would shift every booking by one or two hours depending on daylight saving. All times are entered and shown in Europe/Stockholm ([`src/lib/time-zone.ts`](src/lib/time-zone.ts)). Weeks follow ISO numbering, so 1 January 2027 is in week 53.

**Locking down auth.** Better Auth exposes endpoints like *change password* and *delete user* over HTTP, even if the app has no page for them. With shared demo accounts, anyone could have changed the demo password. The app now allow-lists the four endpoints it actually uses ([`src/lib/auth-paths.ts`](src/lib/auth-paths.ts)).

**Confirmations that can't break a booking.** The confirmation email is sent with Next.js `after()`, once the booking is saved and the customer has been sent on, so a slow or failing email provider never costs a booking. It goes through Resend's HTTP API with a plain `fetch`, carries an `.ics` file built by hand in [`src/lib/calendar-file.ts`](src/lib/calendar-file.ts) (UTC times, escaping and line folding as the iCalendar spec wants), and is skipped when no API key is set, so development and the tests never send email. The same file can be downloaded from *Your bookings*.

**Roles on the server.** Every page and action goes through a small data access layer ([`src/lib/dal.ts`](src/lib/dal.ts)), so hiding a button is never the only thing stopping a customer from reaching admin pages.

## Tests

57 unit tests for the rules (validation, time zones, calendar weeks, calendar files) and 41 Playwright tests that run against a production build with its own database: booking, cancelling, two customers going for the same time, roles, and axe-core accessibility checks of every main page in both themes. All of it runs in GitHub Actions on every pull request.

The screenshots and the GIF above are made by Playwright too (`npm run readme-images`), so they're easy to keep up to date.

## Running it locally

You need Node.js 24 and Docker.

```bash
git clone https://github.com/alexanderjonasson/Bookwell.git
cd Bookwell
npm install
cp .env.example .env      # set a database password and an auth secret
docker compose up -d
npx prisma migrate dev
npm run dev
```

Open http://localhost:3000 and create an account. To make it an admin: `npm run make-admin -- you@example.com`.

```bash
npm test                          # unit tests
npx playwright install chromium   # once
npm run test:e2e                  # end-to-end and accessibility tests
```

## What I'd add next

Reminder emails the day before, sent by a scheduled job.
