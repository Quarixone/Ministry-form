"use client";

import { ReactLenis } from "lenis/react";

/**
 * Inertia smooth scrolling driven by requestAnimationFrame, so it runs at the
 * display's refresh rate (120 Hz on ProMotion / high-refresh screens).
 * Elements that need native scrolling (sheets, dialogs) use `data-lenis-prevent`.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.1, wheelMultiplier: 1, anchors: { offset: -88 }, autoRaf: true }}>
      {children}
    </ReactLenis>
  );
}
