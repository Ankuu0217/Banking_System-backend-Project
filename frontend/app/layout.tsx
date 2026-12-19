import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/Toast";
import "./globals.css";

/* DESIGN.md: Inter is the named substitute for Labil Grotesk.
   Weights 400 (headlines/body), 500 (buttons/eyebrows), 900 (closing only),
   plus italics for isolated accent words. */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "900"],
  style: ["normal", "italic"],
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-src", display: "swap" });

export const metadata: Metadata = {
  title: "Aura Bank — Banking, beautifully ledgered",
  description:
    "A polished Next.js frontend for the Banking System backend: JWT auth, double-entry ledger, idempotent ACID transfers and real-time INR balances.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
