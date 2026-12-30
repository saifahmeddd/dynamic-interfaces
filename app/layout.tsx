import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted so builds work offline; latin subset of the variable font (wght 400-700, wdth 75-100), OFL licensed.
const instrument = localFont({
  src: "./fonts/InstrumentSans-latin.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  variable: "--font-instrument",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

export const metadata: Metadata = {
  title: "Prism",
  description: "A work dashboard that an AI agent assembles for your role",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={instrument.variable}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
