// Better Auth exposes endpoints like change password and delete user over
// HTTP. With shared demo accounts that would let one visitor lock everyone
// else out, so only what the app uses is open. An allow list, so endpoints
// added in later versions start out closed.
export const ALLOWED_AUTH_PATHS = [
  "/sign-up/email",
  "/sign-in/email",
  "/sign-out",
  "/get-session",
] as const;

export function isAllowedAuthPath(path: string): boolean {
  return (ALLOWED_AUTH_PATHS as readonly string[]).includes(path);
}
