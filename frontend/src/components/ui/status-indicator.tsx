"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface StatusIndicatorProps {
  status: "ok" | "error" | "loading" | "idle";
  label?: string;
  className?: string;
}

export function StatusIndicator({ status, label, className }: StatusIndicatorProps) {
  return (
    <div className={cn("inline-flex items-center gap-1.5 text-[11px] font-medium", className)}>
      <span
        className={cn(
          "inline-block h-1.5 w-1.5 rounded-full shrink-0",
          status === "ok" && "bg-emerald-400",
          status === "error" && "bg-rose-400",
          status === "loading" && "bg-sky-400 animate-pulse",
          status === "idle" && "bg-amber-400"
        )}
      />
      {label && (
        <span
          className={cn(
            "tracking-wide",
            status === "ok" && "text-emerald-300",
            status === "error" && "text-rose-300",
            status === "loading" && "text-sky-300",
            status === "idle" && "text-amber-300"
          )}
        >
          {label}
        </span>
      )}
    </div>
  );
}
