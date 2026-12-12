"use client";

import { cn } from "@/lib/utils";
import type { MissionStatus } from "@/lib/missions";
import { useT } from "@/lib/i18n";

const styles: Record<MissionStatus, string> = {
  Pending: "border-amber-200 bg-amber-50 text-amber-700",
  Approved: "border-green-200 bg-green-50 text-green-700",
  Rejected: "border-red-200 bg-red-50 text-red-700",
};

export function StatusBadge({ status, className }: { status: MissionStatus; className?: string }) {
  const { status: label } = useT();
  return (
    <span className={cn("inline-flex h-5.5 shrink-0 items-center gap-1.5 rounded-full border px-2 text-xs leading-none font-medium whitespace-nowrap", styles[status], className)}>
      <span className="size-1.5 rounded-full bg-current" />
      {label(status)}
    </span>
  );
}
