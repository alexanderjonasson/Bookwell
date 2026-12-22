import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

// Only GET: signing in, up and out are server actions. An open POST here would
// let anyone guess passwords past the limit in sign-in-limit.ts.
export const { GET } = toNextJsHandler(auth);
