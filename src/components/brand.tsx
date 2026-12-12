"use client";

import Image from "next/image";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { t } = useT();
  return (
    <Link href="/" className={cn("flex min-w-0 items-center gap-3", className)}>
      <Image src="/emblem.png" alt={t("brand.emblem")} width={176} height={168} priority className="h-auto w-10 shrink-0 sm:w-11" />
      <span className="min-w-0 leading-tight">
        <b className="block truncate text-sm font-semibold">
          {compact ? (
            t("brand.short")
          ) : (
            <>
              <span className="sm:hidden">{t("brand.short")}</span>
              <span className="max-sm:hidden">{t("brand.full")}</span>
            </>
          )}
        </b>
        {!compact && <span className="block truncate text-xs text-muted-foreground sm:hidden">{t("brand.sub")}</span>}
        <span className={cn("block truncate text-xs text-muted-foreground", !compact && "max-sm:hidden")}>
          {compact ? t("brand.sub") : t("brand.dept")}
        </span>
      </span>
    </Link>
  );
}
