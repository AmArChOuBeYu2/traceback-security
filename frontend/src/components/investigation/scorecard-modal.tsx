"use client";

import React, { useEffect } from "react";
import { Award, CheckCircle2, Clock, Filter, Lock, X } from "lucide-react";
import type { Scorecard } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ScorecardProps {
  scorecard: Scorecard;
  onClose?: () => void;
  sourceLabel?: string;
}

export function InvestigationScorecard({
  scorecard,
  onClose,
  sourceLabel,
}: ScorecardProps) {
  const decoysCleared = scorecard.decoy_cleared ?? scorecard.decoys_cleared ?? 0;
  const rawReduced = scorecard.raw_events_reduced ?? scorecard.decoys_cleared ?? 0;
  const citationPct = scorecard.citation_accuracy_percentage ?? 0;
  const reductionPct =
    scorecard.noise_reduction_percentage ?? scorecard.event_reduction_percentage ?? 0;

  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const cardBody = (
    <div
      className="w-full max-w-3xl rounded-lg border border-line bg-surface shadow-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-4 border-b border-line-subtle px-6 py-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-sky-500/25 bg-sky-500/10 text-sky-400">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-100">
                Verification Receipt Scorecard
              </h3>
              <Badge variant={citationPct === 100 ? "emerald" : "amber"}>
                {citationPct}% verified
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {sourceLabel || "Metrics computed from the active investigation pipeline run."}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scorecard"
            className="rounded-md p-1.5 text-slate-400 hover:bg-surface-hover hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-line-subtle bg-canvas p-4">
          <div className="text-[11px] font-medium text-slate-400">Raw Events</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {(scorecard.total_raw_events ?? 0).toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Ingested & normalized</div>
        </div>

        <div className="rounded-md border border-line-subtle bg-canvas p-4">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <Filter className="h-3 w-3 text-emerald-400" />
            Event Reduction
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-300 tabular-nums">
            {reductionPct}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {rawReduced.toLocaleString()} filtered ({decoysCleared.toLocaleString()} sample cleared)
          </div>
        </div>

        <div className="rounded-md border border-line-subtle bg-canvas p-4">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <Lock className="h-3 w-3 text-sky-400" />
            Citation Linkage
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-sky-300 tabular-nums">
            {citationPct}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {citationPct === 100
              ? "All claims reference valid IDs"
              : "Review unverified claims"}
          </div>
        </div>

        <div className="rounded-md border border-line-subtle bg-canvas p-4">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <Clock className="h-3 w-3 text-amber-400" />
            Est. Time Saved
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            ~{scorecard.estimated_triage_minutes_saved ?? 0}m
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Heuristic (events / 1,150)
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle px-6 py-3.5 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          Measured from pipeline run; separate ground-truth benchmarks appear on Scorecard.
        </span>
        {onClose && (
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        )}
      </div>
    </div>
  );

  if (onClose) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Verification Receipt Scorecard"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
        onClick={onClose}
      >
        {cardBody}
      </div>
    );
  }

  return cardBody;
}
