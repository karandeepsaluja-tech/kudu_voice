import type { Metadata } from "next";
import { Fraunces, Hanken_Grotesk, Noto_Kufi_Arabic } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const body = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

// Arabic, not Bengali: Kudu is Saudi, every menu item carries an Arabic name,
// and the agent replies in Arabic when the guest does. The CSS variable keeps
// its original name so the existing stylesheet needs no changes.
const arabic = Noto_Kufi_Arabic({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kudu · Voice Ordering",
  description: "Order at Kudu by voice — dine in, pick up, car pick up, or delivery.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${arabic.variable}`}>
      <body>{children}</body>
    </html>
  );
}