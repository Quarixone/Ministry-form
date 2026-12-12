"use client";

import { Toaster } from "@/components/ui/sonner";
import { useLang } from "@/lib/i18n";

/** Toasts sit bottom-right in English and bottom-left, right-to-left, in Arabic. */
export function AppToaster() {
  const rtl = useLang() === "ar";
  return <Toaster theme="light" position={rtl ? "bottom-left" : "bottom-right"} dir={rtl ? "rtl" : "ltr"} richColors={false} closeButton />;
}
