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

// Counts the attempt as failed before the password is checked, and says whether
// it may go on. Counting first and saving afterwards would let many guesses
// sent at the same moment all pass. A successful sign-in clears the row again.
export async function reserveSignInAttempt(email: string) {
  const [, attempt] = await prisma.$transaction([
    // Rows older than the window no longer count, for anyone
    prisma.signInFailure.deleteMany({ where: { createdAt: { lte: windowStart() } } }),
    prisma.signInFailure.create({ data: { email: email.toLowerCase() } }),
  ]);
  const attempts = await prisma.signInFailure.count({
    where: { email: email.toLowerCase(), createdAt: { gt: windowStart() } },
  });
  if (attempts <= MAX_FAILED_SIGN_INS) return true;

  // A refused attempt doesn't count, or trying again would extend the lock
  await prisma.signInFailure.deleteMany({ where: { id: attempt.id } });
  return false;
}

export async function clearFailedSignIns(email: string) {
  await prisma.signInFailure.deleteMany({ where: { email: email.toLowerCase() } });
}
