# Bookwell

**Online booking for small businesses.**

[![CI](https://github.com/alexanderjonasson/Bookwell/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderjonasson/Bookwell/actions/workflows/ci.yml)

Customers book a time in seconds, leave a message and cancel if plans change. The business adds services and times, sees who booked what, and gets a week calendar of it all.

I built it to practise the parts real products need beyond the basics: accounts with roles, rules the database enforces, accessibility, and tests that run on every pull request.

By [Alexander Jonasson](https://github.com/alexanderjonasson).

**Live demo:** [bookwell-zeta.vercel.app](https://bookwell-zeta.vercel.app). Press **Try as customer** or **Try as admin** on the start page, no sign-up needed. The demo resets every night.

<p align="center">
  <img src="docs/booking-flow.gif" alt="A customer goes from the start page to the available times, books a consultation with a message and gets a confirmation" width="80%" />
</p>

![The landing page: Online booking for small businesses, with buttons to try it as a customer or an admin, next to a picture of the week calendar](docs/landing.png)

<p>
  <img src="docs/booking.png" alt="A customer's booking page: their upcoming bookings, the services and the free times grouped by day" width="49%" />
  <img src="docs/calendar.png" alt="The admin's week calendar with booked times showing who booked them and free times outlined" width="49%" />
</p>
<p>
  <img src="docs/landing-dark.png" alt="The landing page in dark mode" width="66%" />
  <img src="docs/mobile-dark.png" alt="The available times on a phone in dark mode" width="32%" />
</p>

## Features

**For visitors**

- A landing page that explains Bookwell, with one-click demo buttons on the live demo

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

## Architecture

```mermaid
flowchart LR
  browser["Browser"] --> pages["Next.js pages<br/>Server Components"]
  browser -->|forms| actions["Server Actions"]
  pages --> dal["Data access layer<br/>who is signed in, roles"]
  actions --> dal
  actions --> rules["Rules in src/lib<br/>validation, time zones, calendar"]
  dal --> auth["Better Auth<br/>allow-listed endpoints"]
  pages --> prisma["Prisma"]
  actions --> prisma
  auth --> prisma
  prisma --> db[("PostgreSQL<br/>unique bookings,<br/>no overlapping times")]
  cron["GitHub Action<br/>nightly"] -->|reset demo| db
```

There is no separate API: pages are Server Components that read from the database, and forms call Server Actions. Both go through the data access layer, so every request checks who is signed in on the server. The rules that decide what is valid (times, services, bookings, weeks) are plain functions with unit tests, and the database enforces the two rules that must hold even when requests race: one booking per time, and no overlapping times.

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

The project has **52 unit tests** and **41 end-to-end tests**, and all of them run in CI on every push.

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

The images and the GIF at the top of this README are made the same way, against the test database, so they can be refreshed whenever the app changes:

```bash
npm run readme-images             # writes the images in docs/
```

The end-to-end tests create their own database (`booking_test`) next to the app's database, so your own data is never touched.

## Project structure

```
src/
  app/              Pages, layouts and Server Actions
    page.tsx        The landing page
    book/           The available times and the customer's bookings
    book/[timeSlotId]/  The page where a customer confirms a booking
    admin/          Admin pages for times, the week calendar and services
  components/       Header, footer, theme button, forms and admin navigation
  lib/              Auth, data access layer, rules, design classes
e2e/                Playwright tests and helpers for the test database
readme/             The script that makes the README images
prisma/             Database schema and migrations
scripts/            make-admin script
```

## Next steps

- Booking confirmations by email
