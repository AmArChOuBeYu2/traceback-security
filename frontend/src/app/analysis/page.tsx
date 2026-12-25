"use client";

import React, { useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Upload,
  Database,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
  X,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-header";
import { DataSourcePill } from "@/components/common/data-source-banner";
import {
  analyzeLogsWithMeta,
  type DataSource,
  type FileFormat,
  type RawLogEntry,
  type CorrelatedIncident,
} from "@/lib/api-client";
import { severityBadgeVariant } from "@/lib/utils";

const supportedFormats = [
  { ext: "CSV", desc: "Header row with event_id, timestamp, log_source, raw_text (quote-safe)" },
  { ext: "JSON", desc: "Array or single log object containing raw_text or raw field" },
  { ext: "JSONL", desc: "One JSON log object per line" },
  { ext: "Syslog / .log", desc: "Plain text auth.log, syslog, EDR, or DNS query lines" },
];

function detectFormat(content: string, fileName: string): FileFormat {
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "csv") return "csv";
  if (ext === "json") return "json";
  if (ext === "jsonl") return "jsonl";
  const trimmed = content.trim();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const lines = trimmed.split(/\r?\n/).filter(Boolean);
    if (lines.length > 1 && lines.every((l) => l.trim().startsWith("{"))) return "jsonl";
    return "json";
  }
  if (trimmed.includes(",") && trimmed.split(/\r?\n/)[0].includes(",")) return "csv";
  return "syslog";
}

function splitCsvLine(row: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let idx = 0; idx < row.length; idx++) {
    const ch = row[idx];
    if (ch === '"') {
      if (inQuotes && row[idx + 1] === '"') {
        cur += '"';
        idx++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseToRawLogs(content: string, format: FileFormat): { logs: RawLogEntry[]; error?: string } {
  if (!content || !content.trim()) {
    return { logs: [], error: "The selected file is empty. Provide a file with at least one log line." };
  }
  try {
    if (format === "json") {
      const data = JSON.parse(content);
      const arr = Array.isArray(data) ? data : [data];
      if (arr.length === 0) {
        return { logs: [], error: "JSON array is empty." };
      }
      return {
        logs: arr.map((item: Record<string, string>, i: number) => ({
          event_id: item.event_id || item.id || `EVT-${i + 1}`,
          timestamp: item.timestamp || item.ts || new Date().toISOString(),
          log_source: item.log_source || item.source || "json_upload",
          raw_text: item.raw_text || item.raw || JSON.stringify(item),
        })),
      };
    }
    if (format === "jsonl") {
      const lines = content.split(/\r?\n/).filter((l) => l.trim());
      return {
        logs: lines.map((line, i) => {
          try {
            const item = JSON.parse(line);
            return {
              event_id: item.event_id || item.id || `EVT-${i + 1}`,
              timestamp: item.timestamp || item.ts || new Date().toISOString(),
              log_source: item.log_source || item.source || "jsonl_upload",
              raw_text: item.raw_text || item.raw || line,
            };
          } catch {
            return {
              event_id: `EVT-${i + 1}`,
              timestamp: new Date().toISOString(),
              log_source: "jsonl_raw_line",
              raw_text: line,
            };
          }
        }),
      };
    }
    if (format === "csv") {
      const lines = content.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        return { logs: [], error: "CSV file must contain a header row and at least one data row." };
      }
      const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
      return {
        logs: lines.slice(1).map((line, i) => {
          const vals = splitCsvLine(line);
          const obj: Record<string, string> = {};
          header.forEach((h, j) => (obj[h] = vals[j] || ""));
          return {
            event_id: obj.event_id || obj.id || `EVT-${i + 1}`,
            timestamp: obj.timestamp || obj.ts || new Date().toISOString(),
            log_source: obj.log_source || obj.source || "csv_upload",
            raw_text: obj.raw_text || obj.raw || line,
          };
        }),
      };
    }
    const lines = content.split(/\r?\n/).filter((l) => l.trim());
    return {
      logs: lines.map((line, i) => ({
        event_id: `EVT-${i + 1}`,
        timestamp: new Date().toISOString(),
        log_source: "syslog",
        raw_text: line,
      })),
    };
  } catch (e) {
    return {
      logs: [],
      error: `Unable to parse ${format.toUpperCase()} file: ${e instanceof Error ? e.message : "Invalid format"}`,
    };
  }
}

export default function AnalysisPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [activeRunLabel, setActiveRunLabel] = useState<string>("");
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    incident: CorrelatedIncident;
    source: DataSource;
    elapsedMs: number;
    datasetMode: "main" | "heldout" | "upload";
  } | null>(null);
  const [uploadState, setUploadState] = useState<{
    fileName: string;
    fileSize: number;
    format: FileFormat;
    lineCount: number;
    preview: string[];
    parsing: boolean;
    error?: string;
    logs?: RawLogEntry[];
  } | null>(null);

  const runAnalysis = useCallback(
    async (label: string, customLogs?: RawLogEntry[], datasetName?: string) => {
      setAnalyzing(true);
      setActiveRunLabel(label);
      setAnalysisError(null);
      setResult(null);

      try {
        const res = await analyzeLogsWithMeta(customLogs, datasetName);
        setResult({
          incident: res.data,
          source: res.source,
          elapsedMs: res.elapsedMs,
          datasetMode: res.datasetMode,
        });
        if (customLogs && customLogs.length > 0 && typeof window !== "undefined") {
          try {
            sessionStorage.setItem("traceback_last_incident", JSON.stringify(res.data));
            sessionStorage.setItem("traceback_last_source", res.source);
          } catch {
            // ignore storage quota
          }
        }
      } catch (e) {
        setAnalysisError(
          e instanceof Error ? e.message : "Analysis request failed unexpectedly."
        );
      } finally {
        setAnalyzing(false);
      }
    },
    []
  );

  const handleLoadSample = () => {
    sessionStorage.setItem("traceback_mode", "demo");
    sessionStorage.removeItem("traceback_last_incident");
    sessionStorage.removeItem("traceback_last_source");
    runAnalysis("52k Benchmark Dataset", undefined, "benchmark_52k");
  };

  const handleLoadHeldout = () => {
    sessionStorage.setItem("traceback_mode", "heldout");
    sessionStorage.removeItem("traceback_last_incident");
    sessionStorage.removeItem("traceback_last_source");
    runAnalysis("Held-Out Variant Dataset", undefined, "benchmark_heldout");
  };

  const processFile = useCallback((file: File) => {
    setAnalysisError(null);
    setResult(null);
    setUploadState({
      fileName: file.name,
      fileSize: file.size,
      format: "unknown",
      lineCount: 0,
      preview: [],
      parsing: true,
    });
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = String(e.target?.result ?? "");
      const format = detectFormat(content, file.name);
      const lines = content.split(/\r?\n/).filter((l) => l.trim());
      const { logs, error } = parseToRawLogs(content, format);
      setUploadState({
        fileName: file.name,
        fileSize: file.size,
        format,
        lineCount: lines.length,
        preview: lines.slice(0, 6),
        parsing: false,
        error,
        logs,
      });
    };
    reader.onerror = () => {
      setUploadState((prev) =>
        prev ? { ...prev, parsing: false, error: "Browser failed to read the selected file." } : null
      );
    };
    reader.readAsText(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleAnalyzeUpload = () => {
    if (!uploadState?.logs || uploadState.logs.length === 0) return;
    sessionStorage.setItem("traceback_mode", "upload");
    runAnalysis(uploadState.fileName, uploadState.logs);
  };

  const clearUpload = () => {
    setUploadState(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Analyze Security Logs"
        description="Upload a custom log file or run one of the bundled benchmark datasets through the deterministic detection and citation pipeline."
      />

      {/* Bundled Datasets Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                52k Benchmark Dataset
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              52,149 events with embedded 5-phase SSH, PrivEsc, lateral movement, staging, and DNS exfiltration chain.
            </p>
          </div>
          <Button
            onClick={handleLoadSample}
            disabled={analyzing}
            size="sm"
            className="shrink-0"
          >
            Run benchmark
          </Button>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Held-Out Variant Dataset
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Separate entity set (203.0.113.195) for evaluating rule generalization beyond the main benchmark.
            </p>
          </div>
          <Button
            onClick={handleLoadHeldout}
            disabled={analyzing}
            variant="outline"
            size="sm"
            className="shrink-0"
          >
            Run held-out
          </Button>
        </div>
      </div>

      {/* Real In-Flight Status (no simulated stage timers) */}
      {analyzing && (
        <div className="flex items-center gap-3 rounded-lg border border-sky-500/30 bg-sky-500/[0.06] px-5 py-4 text-sm text-slate-100">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-400" />
          <div>
            <div className="font-medium">
              Running analysis on <span className="font-mono text-sky-300">{activeRunLabel}</span>
            </div>
            <p className="text-xs text-slate-400">
              Awaiting response from POST /api/analyze (normalize, baseline, detect, correlate, validate citations).
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {analysisError && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-5 py-4 text-xs text-rose-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <div className="text-sm font-medium text-rose-100">Analysis failed</div>
              <p className="mt-1 leading-relaxed text-rose-200/90">{analysisError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAnalysisError(null)}
            aria-label="Dismiss error"
            className="rounded p-1 text-rose-300 hover:bg-rose-500/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Real Completed Result */}
      {result && !analyzing && (
        <div className="rounded-lg border border-emerald-500/30 bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Analysis complete — {activeRunLabel}
                </h3>
                <p className="text-xs text-slate-400 tabular-nums">
                  Completed in {result.elapsedMs} ms ·{" "}
                  {(result.incident.scorecard?.total_raw_events ?? 0).toLocaleString()} events processed
                </p>
              </div>
            </div>
            <DataSourcePill source={result.source} datasetMode={result.datasetMode} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-line-subtle bg-canvas p-3">
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Incident
              </div>
              <div className="mt-1 font-mono text-xs font-semibold text-slate-100">
                {result.incident.incident_id}
              </div>
            </div>
            <div className="rounded-md border border-line-subtle bg-canvas p-3">
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Severity
              </div>
              <div className="mt-1">
                <Badge variant={severityBadgeVariant(result.incident.severity)}>
                  {result.incident.severity}
                </Badge>
              </div>
            </div>
            <div className="rounded-md border border-line-subtle bg-canvas p-3">
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Alerts detected
              </div>
              <div className="mt-1 font-mono text-xs font-semibold text-slate-100 tabular-nums">
                {result.incident.scorecard?.alerts_detected ?? 0}
              </div>
            </div>
            <div className="rounded-md border border-line-subtle bg-canvas p-3">
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Citation linkage
              </div>
              <div className="mt-1 font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                {result.incident.scorecard?.citation_accuracy_percentage ?? 0}%
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-line-subtle pt-4">
            <Button asChild size="sm">
              <Link href={`/incidents/${result.incident.incident_id}`}>
                Open investigation & receipts
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/incidents">Browse findings</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/overview">View dashboard</Link>
            </Button>
          </div>
        </div>
      )}

      {/* Custom Upload Section */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") fileRef.current?.click();
            }}
            className={`cursor-pointer rounded-lg border border-dashed px-6 py-12 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
              dragging
                ? "border-sky-400 bg-sky-500/[0.06]"
                : "border-line-strong bg-surface hover:border-sky-500/50 hover:bg-surface-elevated"
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json,.jsonl,.txt,.log"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
              }}
              className="hidden"
            />
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md border border-line bg-canvas text-sky-400">
              <Upload className="h-4 w-4" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-200">
              Drop a security log file here, or{" "}
              <span className="text-sky-400">browse from disk</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Accepts .csv, .json, .jsonl, .log, and .txt files. Analyzed locally via the configured engine API.
            </p>
          </div>

          {uploadState && (
            <div className="rounded-lg border border-line bg-surface p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-line-subtle pb-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-sky-400" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-100">
                      {uploadState.fileName}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {(uploadState.fileSize / 1024).toFixed(1)} KB ·{" "}
                      {uploadState.lineCount.toLocaleString()} non-empty lines
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={uploadState.error ? "red" : "cyan"}>
                    {uploadState.format.toUpperCase()}
                  </Badge>
                  <button
                    type="button"
                    onClick={clearUpload}
                    aria-label="Remove selected file"
                    className="rounded p-1 text-slate-400 hover:bg-surface-hover hover:text-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {uploadState.parsing ? (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Parsing file...
                </div>
              ) : uploadState.error ? (
                <div className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  {uploadState.error}
                </div>
              ) : (
                <>
                  <div className="text-xs text-slate-400 tabular-nums">
                    Validated{" "}
                    <span className="font-semibold text-slate-100">
                      {uploadState.logs?.length ?? 0}
                    </span>{" "}
                    log record{(uploadState.logs?.length ?? 0) === 1 ? "" : "s"} ready for analysis.
                  </div>

                  <div className="overflow-x-auto rounded-md border border-line-subtle bg-canvas p-3">
                    <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      Preview (first {uploadState.preview.length} lines)
                    </div>
                    <pre className="font-mono text-[11px] leading-relaxed text-slate-300 whitespace-pre">
                      {uploadState.preview.join("\n")}
                    </pre>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      onClick={handleAnalyzeUpload}
                      disabled={analyzing || !uploadState.logs?.length}
                      size="sm"
                    >
                      {analyzing ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          Run analysis on {uploadState.logs?.length} records
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Supported Formats Sidebar */}
        <div className="lg:col-span-4 rounded-lg border border-line bg-surface p-5 space-y-3 h-fit">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Supported log formats
          </h3>
          <div className="divide-y divide-line-subtle">
            {supportedFormats.map((fmt) => (
              <div key={fmt.ext} className="py-2.5 first:pt-1 last:pb-0">
                <div className="font-mono text-xs font-semibold text-sky-300">
                  {fmt.ext}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  {fmt.desc}
                </p>
              </div>
            ))}
          </div>
          <p className="border-t border-line-subtle pt-3 text-[11px] leading-relaxed text-slate-500">
            Custom uploads require the FastAPI backend to be running. Raw log lines are excluded from external LLM narrative requests.
          </p>
        </div>
      </div>
    </div>
  );
}
