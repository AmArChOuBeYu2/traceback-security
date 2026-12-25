import React from "react";
import { Shield } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-sky-500/30 bg-sky-500/10 text-sky-400">
        <Shield className="h-3.5 w-3.5 stroke-[2.2]" />
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-[13px] font-semibold tracking-[0.14em] text-slate-100">
          TRACE<span className="text-sky-400">BACK</span>
        </span>
        {!compact && (
          <span className="mt-1 text-[10px] font-medium tracking-wider text-slate-500 uppercase">
            Evidence Platform
          </span>
        )}
      </div>
    </div>
  );
}
