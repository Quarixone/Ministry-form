"use client";

import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** English ⇄ العربية toggle for the nav bar. */
export function LangSwitch({ className }: { className?: string }) {
  const { t, lang } = useT();
  const next = lang === "ar" ? "en" : "ar";
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => setLang(next)}
      aria-label={t("lang.switchLabel")}
      className={cn("h-9 shrink-0 gap-1.5 rounded-xl bg-white px-3 text-[13px]", className)}
    >
      <Languages className="size-4" />
      <span lang={next} className={next === "ar" ? "font-[family-name:var(--font-arabic)]" : undefined}>{t("lang.switch")}</span>
    </Button>
  );
}
