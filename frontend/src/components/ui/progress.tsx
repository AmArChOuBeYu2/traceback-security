"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ProgressProps {
  value: number;
  variant?: "cyan" | "emerald" | "amber" | "red";
  size?: "sm" | "md" | "lg";
  className?: string;
  showLabel?: boolean;
}

const variantClasses = {
  cyan: "bg-sky-400",
  emerald: "bg-emerald-400",
  amber: "bg-amber-400",
  red: "bg-rose-500",
};

const sizeClasses = { sm: "h-1", md: "h-1.5", lg: "h-2" };

export function Progress({ value, variant = "cyan", size = "md", className, showLabel }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className={cn("w-full", className)}>
      {showLabel && (
        <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-400 tabular-nums">
          <span>Progress</span>
          <span>{Math.round(clamped)}%</span>
        </div>
      )}
      <div className={cn("w-full overflow-hidden rounded-full bg-surface-hover", sizeClasses[size])}>
        <div
          className={cn("h-full rounded-full transition-all duration-300", variantClasses[variant])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
