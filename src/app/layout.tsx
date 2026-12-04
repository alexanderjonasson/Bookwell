import type { Metadata } from "next";
import { Suspense } from "react";
import { Familjen_Grotesk, Young_Serif } from "next/font/google";
import { DemoBanner } from "@/components/DemoBanner";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ThemeScript } from "@/components/ThemeScript";
import "./globals.css";

// Familjen Grotesk is drawn by Familjen, a studio in Stockholm
const familjen = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin"],
});

// Young Serif for headings: warm and a little old-fashioned, like the name
// on a salon's sign. It only comes in one weight, so headings stay regular.
const youngSerif = Young_Serif({
  variable: "--font-young-serif",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Bookwell", template: "%s – Bookwell" },
  description: "Book a time that suits you",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: ThemeScript adds the dark class before React
    // loads, so the class on <html> is meant to differ from the server's
    <html
      lang="en"
      suppressHydrationWarning
      className={`${familjen.variable} ${youngSerif.variable} h-full antialiased`}>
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
