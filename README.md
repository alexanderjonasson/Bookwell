# Bookwell – Booking App

[![CI](https://github.com/alexanderjonasson/Bookwell/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderjonasson/Bookwell/actions/workflows/ci.yml)

A full-stack booking app for small businesses. The business adds services and available times, and customers sign in to book a time, leave a message and cancel if plans change.

I built it to practise the parts that real products need beyond the basics: user accounts with roles, validation on the server, accessibility, and automated tests that run on every push.

By [Alexander Jonasson](https://github.com/alexanderjonasson).

**Live demo:** [bookwell-zeta.vercel.app](https://bookwell-zeta.vercel.app) – press **Demo admin** or **Demo customer** on the sign-in page to try it without signing up. The demo data resets every night.

![Start page for a signed in customer](docs/home.png)

<p>
  <img src="docs/booking.png" alt="Booking page in dark mode" width="49%" />
  <img src="docs/admin.png" alt="Admin page with upcoming times and bookings" width="49%" />
</p>

## Features

**For customers**

- Create an account and sign in
- See available times with the service, its length and a description
- Book a time on its own page, with an optional message
- See and cancel your own bookings

**For the business (admin)**

- Add services with a name, length and description
- Add available times – the end time is set by the length of the service
- See every upcoming time, who booked it and their message
- A week calendar with every time placed by day and hour, booked times showing who booked them, and links to the previous and next week. On a phone the days become plain lists
- Remove services and times

**Built in**

- A time can never be booked twice, not even if two customers confirm at the same moment
- Two times can never overlap, enforced by the database
- Customers can only cancel their own bookings, and only admins can reach the admin pages
- One-click demo accounts on the live demo, switched off everywhere else
- A calm, consistent design built on design tokens, with a light theme, a dark theme and a theme button. It follows the system setting until the visitor picks one, remembers the choice and never flashes the wrong theme on load
- Works on mobile, with a keyboard and with a screen reader

## Tech stack

| | |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions) with React 19 |
| Language | TypeScript in strict mode |
| Database | PostgreSQL in Docker, with Prisma as the ORM |
| Auth | Better Auth, email and password, with a `role` field |
| Validation | Zod |
| Styling | Tailwind CSS |
| Testing | Vitest (unit), Playwright (end-to-end), axe-core (accessibility) |
| CI | GitHub Actions |
| Hosting | Vercel, with a Neon PostgreSQL database in Frankfurt. A GitHub Action resets the demo data every night |

## How it works

- **Roles are checked on the server.** All checks of who is signed in live in a small data access layer (`src/lib/dal.ts`), marked `server-only`. Every page and every Server Action calls it, so hiding a button is never the only protection.
- **No double bookings.** `Booking.timeSlotId` is `@unique` in the database. Checking "is this time free?" in code is not enough when two requests arrive at the same time, so the database has the final say and the app turns the error into a friendly message.
- **Only the auth endpoints the app uses are open.** Better Auth comes with many endpoints, such as change password and delete user, and they can be called over HTTP even when the app has no page for them. On a demo where everyone shares the same accounts, a visitor could change the demo password and lock everyone else out. An allow list (`src/lib/auth-paths.ts`) lets through only sign-up, sign-in, sign-out and the session, and answers 404 to everything else, including endpoints a future version might add. An end-to-end test checks it as a signed-in user. That is also what makes the one-click demo accounts safe: they only work when `DEMO_MODE=true`, and nobody can change them.
- **No overlapping times.** The admin page checks for overlaps before saving, but for the same reason as above the database has the final say: an exclusion constraint on the time range (`tsrange`, start included, end excluded) refuses any time that overlaps another, while back-to-back times are fine. Prisma can't express this, so it lives in a hand-written migration, and an end-to-end test writes straight to the database to prove it holds without the app.
- **Services decide the length.** Every time belongs to a service, and its end time is calculated from the service's length. Removed services are hidden instead of deleted, so old bookings still work.
- **One time zone for everything.** Times are entered and shown in Europe/Stockholm, wherever the server runs. Cloud servers usually run in UTC, so leaving it to the server would move every time by one or two hours. The unit tests check winter time, summer time and the days the clocks change, and give the same result in any time zone.
- **A calendar that gets weeks right.** Weeks start on Monday and are numbered the Swedish (ISO) way, so 1 January 2027 belongs to week 53. Days are handled as plain dates in Stockholm and only turned into exact moments at the edges, so a week with a daylight saving change is still exactly Monday to Sunday. The rules live in `src/lib/calendar.ts` with their own tests. Each day is a section with a list of its times, so the calendar can be read with a screen reader too.
- **Data migrations.** When times were linked to services, existing times got a general "Appointment" service in the same migration, so no data was lost.
- **Validation in one place.** The rules for services, times and bookings are plain functions in `src/lib/` that are easy to unit test. The Server Actions use them and send the typed values back on error, so forms keep what the user wrote.

## Testing and accessibility

The project has **52 unit tests** and **37 end-to-end tests**, and all of them run in CI on every push.

- **Unit tests** (Vitest) cover the validation rules, for example that a time can't be in the past and that the end time is calculated correctly.
- **End-to-end tests** (Playwright) use a real browser against a production build in demo mode, the way the live demo runs, and a separate test database. They cover booking and cancelling, two customers booking the same time, roles, the admin pages, and that account-changing auth endpoints are closed.
- **Accessibility tests** use axe-core to check every main page against WCAG 2.1 AA, in both light and dark mode. The app also has a skip link, visible focus rings, labels on every input and buttons that say what they do to screen readers (for example "Book Consultation Tue 1 Dec, 09:00–09:45").

## Getting started

You need Node.js 24 and Docker Desktop.

```bash
git clone https://github.com/alexanderjonasson/Bookwell.git
cd Bookwell
npm install
cp .env.example .env
```

In `.env`, set your own database password (in both places) and generate an auth secret with `npx auth@1.7.26 secret`. Then start the database and the app:

```bash
docker compose up -d
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and create an account. To make it an admin:

```bash
npm run make-admin -- you@example.com
```

## Running the tests

```bash
npm test                          # unit tests
npx playwright install chromium   # once, downloads the test browser
npm run test:e2e                  # end-to-end and accessibility tests
```

The end-to-end tests create their own database (`booking_test`) next to the app's database, so your own data is never touched.

## Project structure

```
src/
  app/              Pages, layouts and Server Actions
    admin/          Admin pages for times and services
    book/[timeSlotId]/  The page where a customer confirms a booking
  components/       Forms, header and admin navigation
  lib/              Auth, data access layer, validation rules and shared styles
e2e/                Playwright tests and helpers for the test database
prisma/             Database schema and migrations
scripts/            make-admin script
```

## Next steps

- Booking confirmations by email
