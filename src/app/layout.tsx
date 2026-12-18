import type { Metadata } from "next";
import { Suspense } from "react";
import { Alegreya_Sans, Young_Serif } from "next/font/google";
import { DemoBanner } from "@/components/DemoBanner";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ThemeScript } from "@/components/ThemeScript";
import "./globals.css";

// Alegreya Sans is a humanist face drawn for books, so it sits well
// beside the serif headings
const alegreya = Alegreya_Sans({
  variable: "--font-alegreya",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
});

// Young Serif for headings: warm and a little old-fashioned, like the name
// on a salon's sign. It only comes in one weight, so headings stay regular.
const youngSerif = Young_Serif({
  variable: "--font-young-serif",
  weight: "400",
  subsets: ["latin"],
});

// The site's own address: BETTER_AUTH_URL, or the production domain on Vercel
const siteUrl =
  process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ?
    `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000");

export const metadata: Metadata = {
  // Absolute links for the share image. Without this, Next guesses the
  // address and the build and the server can disagree.
  metadataBase: new URL(siteUrl),
  title: { default: "Bookwell", template: "%s – Bookwell" },
  description:
    "Online booking for small businesses: customers pick a free time and book it, the business manages services, times and bookings.",
  // Large preview when shared; the image itself is app/opengraph-image.tsx
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: ThemeScript adds the dark class before React
    // loads, so the class on <html> is meant to differ from the server's
    <html
      lang="en"
      suppressHydrationWarning
      className={`${alegreya.variable} ${youngSerif.variable} h-full antialiased`}>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col bg-bg text-ink">
        {/* Lets keyboard users jump past the header straight to the content */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:font-semibold focus:text-on-brand">
          Skip to content
        </a>
        <DemoBanner />
        <Suspense fallback={<div className="h-16 border-b border-line bg-surface" />}>
          <Header />
        </Suspense>
        <div id="main" className="flex flex-1 flex-col">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}
