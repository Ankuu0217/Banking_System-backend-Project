import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/Toast";
import { MotionProviders } from "@/components/motion";
import Script from "next/script";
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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f3" },
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
  ],
};

/* Pre-paint theme resolution: runs before first paint so there is never a
   flash of the wrong theme. Preference: localStorage "aura-theme"
   (light | dark | system, default system). */
const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem("aura-theme");var d=p==="dark"||((p!=="light")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.style.colorScheme=d?"dark":"light";}catch(e){document.documentElement.dataset.theme="light";}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <Script id="aura-theme-init" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <MotionProviders>
          <ToastProvider>{children}</ToastProvider>
        </MotionProviders>
      </body>
    </html>
  );
}
