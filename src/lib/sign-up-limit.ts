// Sign-up runs as a server action, past Better Auth's rate limit, so new
// accounts are counted here, per address, in the database.
import "server-only";

import { headers } from "next/headers";
import { prisma } from "./prisma";

export const MAX_ACCOUNTS_PER_HOUR = 5;

// Same order as in sign-in-limit.ts: count this one first and check after, so
// many sign-ups at the same moment can't all pass
export async function reserveSignUp() {
  // Vercel replaces any x-forwarded-for the visitor sends with their real address
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim();
  if (!ip) return true;

  const hourAgo = new Date(Date.now() - 60 * 60_000);
  const [, attempt] = await prisma.$transaction([
    prisma.accountCreation.deleteMany({ where: { createdAt: { lte: hourAgo } } }),
    prisma.accountCreation.create({ data: { ip } }),
  ]);
  const accounts = await prisma.accountCreation.count({ where: { ip, createdAt: { gt: hourAgo } } });
  if (accounts <= MAX_ACCOUNTS_PER_HOUR) return true;

  await prisma.accountCreation.deleteMany({ where: { id: attempt.id } });
  return false;
}
