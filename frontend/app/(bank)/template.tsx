"use client";

/** Route-change transition for the app interior: fade + rise. */
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { DUR, EASE } from "@/components/motion";

export default function BankTemplate({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DUR.page, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
