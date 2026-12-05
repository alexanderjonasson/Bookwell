// Takes the README images. Run with `npm run readme-images`, not with the
// end-to-end tests (see playwright.readme.config.ts).
import fs from "node:fs";
import path from "node:path";
import { test, expect, type Browser, type Page } from "@playwright/test";
import { GIFEncoder, applyPalette, quantize } from "gifenc";
import { PNG } from "pngjs";
import { bookTimeSlot, createService, createTimeSlot, makeAdmin, resetDatabase } from "../e2e/db";
import { signUp } from "../e2e/helpers";
import { addDays, startOfWeek, stockholmDay } from "../src/lib/calendar";
import { stockholmTimeToDate } from "../src/lib/time-zone";

const docs = path.join(__dirname, "..", "docs");
const ADMIN = "anna@example.test";
const KIM = "kim@example.test";
const SARA = "sara@example.test";

// The next `count` weekdays, starting tomorrow
function nextWeekdays(count: number) {
  const days: string[] = [];
  let day = stockholmDay(new Date());
  while (days.length < count) {
    day = addDays(day, 1);
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
    if (weekday !== 0 && weekday !== 6) days.push(day);
  }
  return days;
}

const at = (day: string, time: string) => stockholmTimeToDate(day, time);

async function signedInPage(browser: Browser, email: string, name: string, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const page = await context.newPage();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("test-password-123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toContainText(name);
  return page;
}

// Lets the entrance animations finish, so nothing is caught halfway. The
// scroll-linked ones are left out: they only finish when scrolled past.
const settled = (page: Page) =>
  page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.timeline === document.timeline)
        .map((animation) => animation.finished),
    ),
  );

async function save(page: Page, name: string, clipHeight?: number) {
  await page.waitForTimeout(400); // fonts and transitions
  await settled(page);
  const size = page.viewportSize()!;
  await page.screenshot({
    path: path.join(docs, name),
    clip: { x: 0, y: 0, width: size.width, height: clipHeight ?? size.height },
  });
}

test("README images", async ({ page, browser }) => {
  // Sample data: three services, two weeks of times, a few bookings
  await resetDatabase();
  for (const [name, email] of [
    ["Anna Berg", ADMIN],
    ["Kim Lind", KIM],
    ["Sara Holm", SARA],
  ]) {
    await signUp(page, name, email);
    await page.getByRole("button", { name: "Sign out" }).click();
  }
  await makeAdmin(ADMIN);

  const intro = await createService("Intro call", 20, "A short free call to see if coaching is right for you");
  const cv = await createService("CV review", 45, "We go through your CV and LinkedIn profile line by line");
  const interview = await createService("Interview practice", 60, "A mock interview for the job you're applying for, with feedback on every answer");
  const plan = await createService("Career plan", 90, "Map out where you want to be in a few years and the steps to get there");
  const schedule: [string, number, number][] = [
    ["09:00", intro, 20],
    ["10:00", cv, 45],
    ["13:00", interview, 60],
    ["15:00", plan, 90],
  ];
  const days = nextWeekdays(8);
  for (const [i, day] of days.entries()) {
    for (const [j, [time, serviceId, minutes]] of schedule.entries()) {
      if ((i + j) % 3 === 2) continue; // not every slot every day
      const start = at(day, time);
      await createTimeSlot(start, new Date(start.getTime() + minutes * 60_000), serviceId);
    }
  }
  await bookTimeSlot(at(days[0], "09:00"), SARA, "I'm switching from teaching to UX");
  await bookTimeSlot(at(days[1], "13:00"), SARA);
  await bookTimeSlot(at(days[2], "10:00"), KIM, "Final interview for a frontend role on Friday");
  await bookTimeSlot(at(days[3], "10:00"), SARA);
  await bookTimeSlot(at(days[5], "13:00"), KIM);
  await bookTimeSlot(at(days[6], "09:00"), SARA);

  fs.mkdirSync(docs, { recursive: true });

  // Landing page, light and dark
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Next free times" })).toBeVisible();
  await save(page, "landing.png");
  await page.emulateMedia({ colorScheme: "dark" });
  await save(page, "landing-dark.png");

  // A customer's booking page
  const kim = await signedInPage(browser, KIM, "Kim Lind");
  await kim.goto("/book");
  await expect(kim.getByRole("region", { name: "Free times", exact: true })).toBeVisible();
  await kim.evaluate(() => window.scrollTo(0, document.querySelector("#my-bookings")!.getBoundingClientRect().top + window.scrollY - 110));
  await save(kim, "booking.png");

  // The admin's week calendar, for the week of the first bookings
  const anna = await signedInPage(browser, ADMIN, "Anna Berg", { viewport: { width: 1280, height: 1000 } });
  // Next week, which has a full five days of times
  await anna.goto(`/admin/calendar?week=${startOfWeek(addDays(days[0], 7))}`);
  await expect(anna.getByRole("heading", { name: /^Week / })).toBeVisible();
  await save(anna, "calendar.png");

  // The booking page on a phone, in dark mode
  const phone = await signedInPage(browser, KIM, "Kim Lind", {
    viewport: { width: 390, height: 844 },
    colorScheme: "dark",
  });
  await phone.goto("/book");
  await expect(phone.getByRole("region", { name: "Free times", exact: true })).toBeVisible();
  await phone.evaluate(() => window.scrollTo(0, document.querySelector("#available-times")!.getBoundingClientRect().top + window.scrollY - 80));
  await save(phone, "mobile-dark.png");

  // GIF: a customer books a time with a message
  const flow = await signedInPage(browser, SARA, "Sara Holm", { viewport: { width: 1000, height: 640 } });
  const frames: { png: Buffer; ms: number }[] = [];
  const snap = async (ms: number) => {
    await flow.waitForTimeout(350);
    await settled(flow);
    frames.push({ png: await flow.screenshot(), ms });
  };
  await flow.goto("/");
  await expect(flow.getByRole("region", { name: "Next free times" })).toBeVisible();
  await snap(1800);
  await flow.getByRole("link", { name: "All times" }).click();
  await expect(flow.getByRole("region", { name: "Free times", exact: true })).toBeVisible();
  await flow.evaluate(() => window.scrollTo(0, document.querySelector("#available-times")!.getBoundingClientRect().top + window.scrollY - 80));
  await snap(1600);
  await flow.getByRole("region", { name: "Free times", exact: true }).getByRole("link", { name: /^Book / }).first().click();
  await expect(flow.getByRole("button", { name: "Confirm booking" })).toBeVisible();
  await snap(1200);
  await flow.getByLabel("Message").pressSequentially("Looking forward to it!", { delay: 30 });
  await snap(1200);
  await flow.getByRole("button", { name: "Confirm booking" }).click();
  await expect(flow.getByRole("status")).toContainText("Your booking is confirmed");
  await flow.evaluate(() => window.scrollTo(0, 0));
  await snap(2600);

  const gif = GIFEncoder();
  for (const frame of frames) {
    const { data, width, height } = PNG.sync.read(frame.png);
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), width, height, { palette, delay: frame.ms });
  }
  gif.finish();
  fs.writeFileSync(path.join(docs, "booking-flow.gif"), gif.bytes());
});
