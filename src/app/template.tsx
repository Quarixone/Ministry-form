"use client";

import { motion, useReducedMotion } from "motion/react";

/** Soft fade-and-rise on every route change (form ↔ sign in ↔ dashboard). Opacity/transform only. */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="flex min-h-full flex-1 flex-col"
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
