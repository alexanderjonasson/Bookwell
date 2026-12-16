// Sign-in runs as a server action through auth.api, and Better Auth's rate
// limit only covers requests to its HTTP endpoints. So wrong passwords are
// counted here, per email, in the database (memory is lost between
// serverless calls). Per email and not per IP: guessing from many IPs is
// stopped too, at the cost that someone can lock an account for a while.
import "server-only";

import { prisma } from "./prisma";

export const MAX_FAILED_SIGN_INS = 5;
const WINDOW_MS = 15 * 60_000;

const windowStart = () => new Date(Date.now() - WINDOW_MS);

export async function isSignInBlocked(email: string) {
  const failures = await prisma.signInFailure.count({
    where: { email: email.toLowerCase(), createdAt: { gt: windowStart() } },
  });
  return failures >= MAX_FAILED_SIGN_INS;
}

export async function recordFailedSignIn(email: string) {
  await prisma.$transaction([
    // Rows older than the window no longer count, for anyone
    prisma.signInFailure.deleteMany({ where: { createdAt: { lte: windowStart() } } }),
    prisma.signInFailure.create({ data: { email: email.toLowerCase() } }),
  ]);
}

export async function clearFailedSignIns(email: string) {
  await prisma.signInFailure.deleteMany({ where: { email: email.toLowerCase() } });
}
