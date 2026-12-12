import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex min-w-0 items-center gap-3", className)}>
      <Image src="/emblem.png" alt="State of Kuwait emblem" width={176} height={168} priority className="h-auto w-10 shrink-0 sm:w-11" />
      <span className="min-w-0 leading-tight">
        <b className="block truncate text-sm font-semibold">
          {compact ? (
            "Ministry of Electricity & Water"
          ) : (
            <>
              <span className="sm:hidden">Ministry of Electricity &amp; Water</span>
              <span className="max-sm:hidden">Ministry of Electricity &amp; Water &amp; Renewable Energy</span>
            </>
          )}
        </b>
        {!compact && <span className="block truncate text-xs text-muted-foreground sm:hidden">&amp; Renewable Energy · State of Kuwait</span>}
        <span className={cn("block truncate text-xs text-muted-foreground", !compact && "max-sm:hidden")}>
          {compact ? "Renewable Energy · Admin" : "Contracts and Maintenance · Civil Works"}
        </span>
      </span>
    </Link>
  );
}
