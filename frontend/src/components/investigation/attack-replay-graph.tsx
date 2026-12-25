"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronsLeft,
  ChevronsRight,
  ArrowRight,
  Terminal,
  Layers,
  Copy,
  Check,
} from "lucide-react";
import {
  type AttackReplayStep,
  type RawLogEntry,
  type DataSource,
  fetchRawLogsWithMeta,
} from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ReplayProps {
  steps: AttackReplayStep[];
}

interface TimelineItem {
  key: string;
  label: string;
  title: string;
  mitre_technique: string;
  timestamp: string;
  endTimestamp: string;
  source_entity: string;
  target_entity: string;
  action_summary: string;
  evidence_event_ids: string[];
  groupedCount: number;
  rangeText: string;
}

export function AttackReplayGraph({ steps }: ReplayProps) {
  const [groupSimilar, setGroupSimilar] = useState<boolean>(true);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(2200);
  const [rawLogs, setRawLogs] = useState<RawLogEntry[]>([]);
  const [totalMatched, setTotalMatched] = useState<number>(0);
  const [logSource, setLogSource] = useState<DataSource>("live");
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const items: TimelineItem[] = useMemo(() => {
    if (!steps || steps.length === 0) return [];
    if (!groupSimilar) {
      return steps.map((st) => ({
        key: `step-${st.step_number}`,
        label: `STEP ${String(st.step_number).padStart(2, "0")}`,
        title: st.title,
        mitre_technique: st.mitre_technique,
        timestamp: st.timestamp,
        endTimestamp: st.timestamp,
        source_entity: st.source_entity,
        target_entity: st.target_entity,
        action_summary: st.action_summary,
        evidence_event_ids: st.evidence_event_ids,
        groupedCount: 1,
        rangeText: `Step ${st.step_number}`,
      }));
    }

    const grouped: TimelineItem[] = [];
    for (const st of steps) {
      const prev = grouped[grouped.length - 1];
      if (
        prev &&
        prev.title === st.title &&
        prev.mitre_technique === st.mitre_technique &&
        prev.source_entity === st.source_entity &&
        prev.target_entity === st.target_entity
      ) {
        const merged = Array.from(
          new Set([...prev.evidence_event_ids, ...st.evidence_event_ids])
        );
        prev.evidence_event_ids = merged;
        prev.groupedCount += 1;
        prev.endTimestamp = st.timestamp;
        prev.rangeText = `${prev.groupedCount} consecutive alerts`;
      } else {
        grouped.push({
          key: `grp-${st.step_number}`,
          label: `STAGE ${String(grouped.length + 1).padStart(2, "0")}`,
          title: st.title,
          mitre_technique: st.mitre_technique,
          timestamp: st.timestamp,
          endTimestamp: st.timestamp,
          source_entity: st.source_entity,
          target_entity: st.target_entity,
          action_summary: st.action_summary,
          evidence_event_ids: [...st.evidence_event_ids],
          groupedCount: 1,
          rangeText: `Step ${st.step_number}`,
        });
      }
    }
    return grouped;
  }, [steps, groupSimilar]);

  useEffect(() => {
    setCurrentIndex((prev) => Math.min(prev, Math.max(0, items.length - 1)));
    setIsPlaying(false);
  }, [groupSimilar, items.length]);

  useEffect(() => {
    if (!isPlaying || items.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev >= items.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => clearInterval(interval);
  }, [isPlaying, items.length, speedMs]);

  const activeItem = items[currentIndex] || items[0];

  useEffect(() => {
    if (!activeItem) return;
    let cancelled = false;
    setLoadingLogs(true);
    fetchRawLogsWithMeta(activeItem.evidence_event_ids, 20).then((res) => {
      if (cancelled) return;
      setRawLogs(res.logs);
      setTotalMatched(res.total_matched);
      setLogSource(res.source);
      setLoadingLogs(false);
    });
    return () => {
      cancelled = true;
    };
  }, [activeItem?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const copyRaw = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  if (!items.length || !activeItem) {
    return (
      <div className="rounded-lg border border-line bg-surface p-10 text-center text-xs text-slate-400">
        No replay sequence available for the current dataset.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Control Toolbar + Scrubber */}
      <div className="rounded-lg border border-line bg-surface p-5 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setIsPlaying(false);
                setCurrentIndex(0);
              }}
              disabled={currentIndex === 0}
              aria-label="First stage"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setIsPlaying(false);
                setCurrentIndex((p) => Math.max(0, p - 1));
              }}
              disabled={currentIndex === 0}
              aria-label="Previous step"
            >
              <SkipBack className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (currentIndex >= items.length - 1 && !isPlaying) {
                  setCurrentIndex(0);
                }
                setIsPlaying(!isPlaying);
              }}
              className="min-w-[116px]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" /> Play replay
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setIsPlaying(false);
                setCurrentIndex((p) => Math.min(items.length - 1, p + 1));
              }}
              disabled={currentIndex >= items.length - 1}
              aria-label="Next step"
            >
              <SkipForward className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setIsPlaying(false);
                setCurrentIndex(items.length - 1);
              }}
              disabled={currentIndex >= items.length - 1}
              aria-label="Last stage"
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Speed selector */}
            <div className="inline-flex items-center rounded-md border border-line bg-canvas p-0.5 text-[11px]">
              {[
                { label: "0.5x", ms: 3400 },
                { label: "1x", ms: 2200 },
                { label: "2x", ms: 1100 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setSpeedMs(opt.ms)}
                  className={cn(
                    "rounded px-2 py-1 font-mono font-medium transition-colors",
                    speedMs === opt.ms
                      ? "bg-surface-elevated text-sky-300"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Grouping toggle */}
            <button
              type="button"
              onClick={() => setGroupSimilar((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
                groupSimilar
                  ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                  : "border-line bg-surface-elevated text-slate-300 hover:text-slate-100"
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              {groupSimilar ? `Grouped (${items.length} of ${steps.length})` : `All steps (${steps.length})`}
            </button>
          </div>
        </div>

        {/* Scrubber */}
        <div className="space-y-1.5">
          <input
            type="range"
            min={0}
            max={Math.max(0, items.length - 1)}
            value={currentIndex}
            onChange={(e) => {
              setIsPlaying(false);
              setCurrentIndex(Number(e.target.value));
            }}
            aria-label="Replay timeline scrubber"
            className="tb-range"
          />
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
            <span>
              PHASE {currentIndex + 1} OF {items.length}
            </span>
            <span>{activeItem.timestamp}</span>
          </div>
        </div>
      </div>

      {/* Main Split: Sequence Rail + Active Transition & Evidence */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Sequence Rail */}
        <div className="lg:col-span-4 rounded-lg border border-line bg-surface flex flex-col">
          <div className="flex items-center justify-between border-b border-line-subtle px-4 py-3">
            <span className="text-xs font-semibold text-slate-200">
              Attack Sequence
            </span>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {steps.length} total alerts
            </span>
          </div>
          <div className="max-h-[540px] divide-y divide-line-subtle overflow-y-auto">
            {items.map((item, idx) => {
              const isActive = idx === currentIndex;
              const isPassed = idx < currentIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentIndex(idx);
                  }}
                  className={cn(
                    "relative flex w-full items-start gap-3 px-4 py-3 text-left transition-colors",
                    isActive
                      ? "bg-sky-500/[0.07]"
                      : "hover:bg-surface-hover/50"
                  )}
                >
                  {isActive && (
                    <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-sky-400" />
                  )}
                  <span
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-semibold tabular-nums",
                      isActive
                        ? "border-sky-400 bg-sky-500/20 text-sky-300"
                        : isPassed
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-line bg-canvas text-slate-500"
                    )}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-100">
                        {item.title}
                      </span>
                      {item.groupedCount > 1 && (
                        <Badge variant="default" className="font-mono text-[10px] tabular-nums">
                          x{item.groupedCount}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-500">
                      <span className="text-sky-400/90">
                        {item.mitre_technique.split(" ")[0]}
                      </span>
                      <span>·</span>
                      <span>{item.evidence_event_ids.length} events</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Step Canvas + Evidence Logs */}
        <div className="lg:col-span-8 space-y-5">
          {/* Transition Card */}
          <div className="rounded-lg border border-line bg-surface p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line-subtle pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="red">
                    PHASE {currentIndex + 1} OF {items.length}
                  </Badge>
                  <Badge variant="cyan" className="font-mono text-[10px]">
                    {activeItem.mitre_technique}
                  </Badge>
                  {activeItem.groupedCount > 1 && (
                    <Badge variant="outline" className="tabular-nums">
                      {activeItem.groupedCount} consecutive alerts grouped
                    </Badge>
                  )}
                </div>
                <h3 className="text-base font-semibold text-slate-100">
                  {activeItem.title}
                </h3>
              </div>
              <div className="text-left font-mono text-[11px] text-slate-400 sm:text-right tabular-nums">
                <div>{activeItem.timestamp}</div>
                {activeItem.endTimestamp !== activeItem.timestamp && (
                  <div className="text-slate-500">to {activeItem.endTimestamp}</div>
                )}
              </div>
            </div>

            {/* Entity Flow */}
            <div className="flex flex-col items-center justify-between gap-4 rounded-md border border-line-subtle bg-canvas px-5 py-6 md:flex-row">
              <div className="w-full rounded-md border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 text-center md:w-52">
                <div className="text-[10px] font-medium uppercase tracking-wider text-amber-300">
                  Source entity
                </div>
                <div className="mt-1 break-all font-mono text-sm font-semibold text-slate-100">
                  {activeItem.source_entity}
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center gap-2 px-2 text-center">
                <p className="max-w-sm text-xs leading-relaxed text-slate-300">
                  {activeItem.action_summary}
                </p>
                <div className="flex w-full max-w-[180px] items-center gap-1 text-sky-400">
                  <div className="h-px flex-1 bg-sky-500/50" />
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </div>
              </div>

              <div className="w-full rounded-md border border-rose-500/25 bg-rose-500/[0.06] px-4 py-3 text-center md:w-52">
                <div className="text-[10px] font-medium uppercase tracking-wider text-rose-300">
                  Target entity
                </div>
                <div className="mt-1 break-all font-mono text-sm font-semibold text-slate-100">
                  {activeItem.target_entity}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="mr-1 font-medium text-slate-500">
                Cited IDs ({activeItem.evidence_event_ids.length}):
              </span>
              {activeItem.evidence_event_ids.slice(0, 10).map((eid) => (
                <span
                  key={eid}
                  className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-sky-300"
                >
                  {eid}
                </span>
              ))}
              {activeItem.evidence_event_ids.length > 10 && (
                <span className="font-mono text-[10px] text-slate-500">
                  +{activeItem.evidence_event_ids.length - 10} more
                </span>
              )}
            </div>
          </div>

          {/* Linked Raw Logs for Current Replay Stage */}
          <div className="rounded-lg border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle px-5 py-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-semibold text-slate-200">
                  Underlying Raw Log Evidence
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={logSource === "live" ? "emerald" : "amber"} className="text-[10px]">
                  {logSource === "live" ? "Live API" : "Demo fixture"}
                </Badge>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {rawLogs.length} / {totalMatched} shown
                </span>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto bg-canvas/60 p-4 space-y-2">
              {loadingLogs ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Loading evidence logs for this stage...
                </div>
              ) : rawLogs.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No raw logs returned for these event IDs.
                </div>
              ) : (
                rawLogs.map((log, idx) => (
                  <div
                    key={`${log.event_id}-${idx}`}
                    className="rounded border border-line bg-surface p-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="font-semibold text-sky-300">
                        {log.event_id}{" "}
                        <span className="text-slate-500">({log.log_source})</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500 tabular-nums">
                          {log.timestamp}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyRaw(log.raw_text, log.event_id)}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-sky-300"
                        >
                          {copiedId === log.event_id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>
                    <pre className="mt-1.5 overflow-x-auto font-mono text-[11px] text-slate-300 whitespace-pre">
                      {log.raw_text}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
