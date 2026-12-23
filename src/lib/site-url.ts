// The site's own address: BETTER_AUTH_URL, or the production domain on Vercel.
// Never taken from the request, since the visitor controls its headers.
export const siteUrl =
  process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ?
    `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000");
