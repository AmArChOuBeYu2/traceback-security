"use client";

import React from "react";
import { Filter } from "lucide-react";
import type { Scorecard } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";

interface FunnelProps {
  rawCount?: number;
  normalizedCount?: number;
  alertsCount?: number;
  incidentsCount?: number;
  noiseReductionPct?: number;
  scorecard?: Scorecard | null;
  loading?: boolean;
}

export function FunnelVisualizer({
  rawCount,
  normalizedCount,
  alertsCount,
  incidentsCount,
  noiseReductionPct,
  scorecard,
  loading = false,
}: FunnelProps) {
  if (loading) {
    return (
      <div className="rounded-lg border border-line bg-surface p-5 space-y-4">
        <Skeleton className="h-4 w-48" />
        <div className="space-y-3">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-10/12" />
          <Skeleton className="h-11 w-8/12" />
        </div>
      </div>
    );
  }

  const totalRaw = scorecard?.total_raw_events ?? rawCount ?? 0;
  const totalNorm = scorecard?.normalized_events ?? normalizedCount ?? totalRaw;
  const totalAlerts = scorecard?.alerts_detected ?? alertsCount ?? 0;
  const totalIncidents = scorecard?.incidents_correlated ?? incidentsCount ?? 0;
  const reductionPct =
    scorecard?.noise_reduction_percentage ??
    scorecard?.event_reduction_percentage ??
    noiseReductionPct ??
    0;
  const rawFiltered =
    scorecard?.raw_events_reduced ?? Math.max(0, totalRaw - totalAlerts);

  const stages = [
    {
      step: "01",
      label: "Raw log events ingested",
      sub: "Source stream before parsing",
      value: totalRaw.toLocaleString(),
      barPct: totalRaw > 0 ? 100 : 0,
      barClass: "bg-slate-500/70",
      valueClass: "text-slate-100",
    },
    {
      step: "02",
      label: "Normalized & baselined",
      sub: "Mapped to unified event schema",
      value: totalNorm.toLocaleString(),
      barPct: totalRaw > 0 ? Math.max(2, (totalNorm / totalRaw) * 100) : 0,
      barClass: "bg-sky-400/70",
      valueClass: "text-slate-100",
    },
    {
      step: "03",
      label: "Deterministic rule alerts",
      sub: "Matched MITRE-aligned rules",
      value: `${totalAlerts.toLocaleString()} alert${totalAlerts === 1 ? "" : "s"}`,
      barPct: totalAlerts > 0 ? Math.max(6, Math.min(48, (totalAlerts / Math.max(1, totalRaw)) * 1000)) : 0,
      barClass: "bg-amber-400/80",
      valueClass: "text-amber-300",
    },
    {
      step: "04",
      label: "Correlated incident",
      sub: totalIncidents > 0 ? `${rawFiltered.toLocaleString()} non-evidence events filtered` : "No attack chain correlated",
      value: `${totalIncidents} incident${totalIncidents === 1 ? "" : "s"}`,
      barPct: totalIncidents > 0 ? 4 : 0,
      barClass: totalIncidents > 0 ? "bg-rose-500" : "bg-slate-700",
      valueClass: totalIncidents > 0 ? "text-rose-300" : "text-slate-400",
    },
  ];

  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-col gap-2 border-b border-line-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-sky-400" />
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Event-to-Incident Reduction Funnel
            </h3>
            <p className="text-xs text-slate-400">
              Compression from raw log volume to evidence-backed findings
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 self-start rounded border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 tabular-nums sm:self-auto">
          {reductionPct}% raw event reduction
        </div>
      </div>

      <div className="mt-4 divide-y divide-line-subtle">
        {stages.map((stage) => (
          <div key={stage.step} className="py-3 first:pt-1 last:pb-1">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {stage.step}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium text-slate-200">
                    {stage.label}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {stage.sub}
                  </div>
                </div>
              </div>
              <div
                className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${stage.valueClass}`}
              >
                {stage.value}
              </div>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-canvas">
              <div
                className={`h-full rounded-full transition-all duration-500 ${stage.barClass}`}
                style={{ width: `${stage.barPct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
