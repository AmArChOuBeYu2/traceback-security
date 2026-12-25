import React from "react";
import { Database, Info, Server } from "lucide-react";
import type { DataSource } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export function DataSourcePill({
  source,
  datasetMode,
  className,
}: {
  source: DataSource;
  datasetMode?: "main" | "heldout" | "upload";
  className?: string;
}) {
  const datasetLabel =
    datasetMode === "heldout"
      ? "Held-out dataset"
      : datasetMode === "upload"
      ? "Uploaded dataset"
      : "52k benchmark";

  if (source === "live") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300",
          className
        )}
      >
        <Server className="h-3 w-3" />
        Live engine · {datasetLabel}
      </span>
    );
  }

  if (source === "demo") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300",
          className
        )}
      >
        <Database className="h-3 w-3" />
        Offline demo fixture · {datasetLabel}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded border border-line bg-surface-elevated px-2 py-0.5 text-[11px] font-medium text-slate-400",
        className
      )}
    >
      <Info className="h-3 w-3" />
      Source pending
    </span>
  );
}
