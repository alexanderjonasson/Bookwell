// Better Auth comes with many endpoints (change password, change email,
// delete user, reset password ...). This app only signs people up, in and
// out, and reads the session, all from the server. Every other endpoint is
// switched off, so nobody can call it directly over HTTP. That matters for
// the live demo, where everyone shares the same demo accounts: otherwise a
// visitor could change the demo password and lock everyone else out.
//
// An allow list rather than a block list, so endpoints added in a future
// Better Auth version stay closed until the app chooses to use them.
export const ALLOWED_AUTH_PATHS = [
  "/sign-up/email",
  "/sign-in/email",
  "/sign-out",
  "/get-session",
] as const;

export function isAllowedAuthPath(path: string): boolean {
  return (ALLOWED_AUTH_PATHS as readonly string[]).includes(path);
}
