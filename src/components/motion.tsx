"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Fades and lifts content in when it scrolls into view. Only transform + opacity animate (GPU-composited). */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
  id,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "article" | "span";
  id?: string;
}) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M
      id={id}
      className={className}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -6% 0px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </M>
  );
}

/** Animated number that counts from its previous value to the new one. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = animate(prev.current, value, {
      duration: 0.8,
      ease: EASE,
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    prev.current = value;
    return () => c.stop();
  }, [value]);
  return (
    <span ref={ref} className={className}>
      0
    </span>
  );
}
