"use client";

import { cn } from "@/lib/utils";
import type { MissionStatus } from "@/lib/missions";
import { useT } from "@/lib/i18n";

const styles: Record<MissionStatus, string> = {
  Pending: "bg-amber-50 text-amber-700",
  Approved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-600",
};

export function StatusBadge({ status, className }: { status: MissionStatus; className?: string }) {
  const { status: label } = useT();
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center rounded-md px-2 text-xs leading-none font-medium whitespace-nowrap", styles[status], className)}>
      {label(status)}
    </span>
  );
}
