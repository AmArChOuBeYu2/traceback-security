"use client";

import React from "react";
import { CheckCircle2, EyeOff } from "lucide-react";
import type { DecoySummary } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";

interface DecoyProps {
  decoys: DecoySummary[];
  totalClearedCount: number;
}

export function ClearedDecoysPanel({ decoys, totalClearedCount = 0 }: DecoyProps) {
  return (
    <section className="rounded-lg border border-line bg-surface">
      <div className="flex flex-col gap-2 border-b border-line-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Sample Non-Flagged Events
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Representative background log lines that did not trigger deterministic rules
            </p>
          </div>
        </div>
        <Badge variant="emerald" className="self-start tabular-nums sm:self-auto">
          {totalClearedCount.toLocaleString()} events not in evidence set
        </Badge>
      </div>

      {decoys.length === 0 ? (
        <div className="px-5 py-8 text-center text-xs text-slate-500">
          No sample non-flagged events returned for this dataset.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-line-subtle bg-canvas/60 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                <th className="px-5 py-2.5">Event ID</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Log Preview</th>
                <th className="px-5 py-2.5">Disposition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {decoys.map((decoy) => (
                <tr
                  key={decoy.event_id}
                  className="transition-colors hover:bg-surface-hover/50"
                >
                  <td className="whitespace-nowrap px-5 py-3 font-mono font-medium text-slate-200">
                    {decoy.event_id}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {decoy.log_source}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-400 tabular-nums">
                    {decoy.timestamp}
                  </td>
                  <td className="max-w-md px-4 py-3 font-mono text-[11px] text-slate-300">
                    <span className="line-clamp-1">{decoy.description}</span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Cleared
                    </span>
                    <div className="mt-0.5 max-w-[240px] truncate text-[10px] text-slate-500" title={decoy.reason_cleared}>
                      {decoy.reason_cleared}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
