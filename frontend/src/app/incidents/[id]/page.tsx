"use client";

import React, { useEffect, useState, useMemo, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Play,
  Search,
  Terminal,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DataSourcePill } from "@/components/common/data-source-banner";
import {
  type CorrelatedIncident,
  type NarrativeClaim,
  type RawLogEntry,
  type DataSource,
  analyzeLogsWithMeta,
  fetchRawLogsWithMeta,
} from "@/lib/api-client";
import { cn, severityBadgeVariant } from "@/lib/utils";

export default function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: routeIncidentId } = use(params);

  const [incident, setIncident] = useState<CorrelatedIncident | null>(null);
  const [dataSource, setDataSource] = useState<DataSource>("unavailable");
  const [datasetMode, setDatasetMode] = useState<"main" | "heldout" | "upload">("main");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mobileTab, setMobileTab] = useState<"narrative" | "evidence">("narrative");
  const [rawLogs, setRawLogs] = useState<RawLogEntry[]>([]);
  const [totalMatched, setTotalMatched] = useState(0);
  const [logSource, setLogSource] = useState<DataSource>("live");
  const [logsLoading, setLogsLoading] = useState(false);
  const [receiptSearch, setReceiptSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    analyzeLogsWithMeta()
      .then((res) => {
        if (cancelled) return;
        setIncident(res.data);
        setDataSource(res.source);
        setDatasetMode(res.datasetMode);
        setSelectedIndex(0);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load incident.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [routeIncidentId]);

  const claims: NarrativeClaim[] = incident?.narrative || [];
  const activeClaim = claims[selectedIndex] || claims[0] || null;

  useEffect(() => {
    if (!activeClaim) {
      setRawLogs([]);
      setTotalMatched(0);
      return;
    }
    if (!activeClaim.evidence_event_ids || activeClaim.evidence_event_ids.length === 0) {
      setRawLogs([]);
      setTotalMatched(0);
      setLogsLoading(false);
      return;
    }
    let cancelled = false;
    setLogsLoading(true);
    setReceiptSearch("");
    fetchRawLogsWithMeta(activeClaim.evidence_event_ids, 50).then((res) => {
      if (cancelled) return;
      setRawLogs(res.logs);
      setTotalMatched(res.total_matched);
      setLogSource(res.source);
      setLogsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [activeClaim?.claim_id, incident?.incident_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredLogs = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    if (!q) return rawLogs;
    return rawLogs.filter(
      (l) =>
        l.event_id.toLowerCase().includes(q) ||
        l.raw_text.toLowerCase().includes(q) ||
        l.log_source.toLowerCase().includes(q)
    );
  }, [rawLogs, receiptSearch]);

  const verifiedCount = claims.filter(
    (c) => c.is_verified && c.evidence_event_ids.length > 0
  ).length;
  const citationPct = incident?.scorecard?.citation_accuracy_percentage ?? 0;
  const idMismatch =
    !loading &&
    incident &&
    routeIncidentId &&
    incident.incident_id !== decodeURIComponent(routeIncidentId);

  const nextClaim =
    selectedIndex < claims.length - 1 ? claims[selectedIndex + 1] : null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4 border-b border-line-subtle pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/incidents"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to incidents
          </Link>
          <DataSourcePill source={dataSource} datasetMode={datasetMode} />
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {loading ? (
                <Skeleton className="h-5 w-24" />
              ) : (
                <Badge variant={severityBadgeVariant(incident?.severity || "")}>
                  {incident?.severity ?? "UNKNOWN"}
                </Badge>
              )}
              <span className="font-mono text-xs text-slate-400">
                {incident?.incident_id || decodeURIComponent(routeIncidentId)}
              </span>
              {!loading && (
                <Badge
                  variant={
                    claims.length > 0 && verifiedCount === claims.length
                      ? "emerald"
                      : "amber"
                  }
                >
                  {claims.length > 0 && verifiedCount === claims.length ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <AlertTriangle className="h-3 w-3" />
                  )}
                  {verifiedCount}/{claims.length} claims verified
                </Badge>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100 sm:text-2xl">
              {loading
                ? "Loading investigation..."
                : incident?.title || "Incident details"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/replay">
                <Play className="h-3.5 w-3.5" />
                Attack replay
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/scorecard">
                <Award className="h-3.5 w-3.5" />
                Scorecard
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {idMismatch && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Requested ID <span className="font-mono">{decodeURIComponent(routeIncidentId)}</span>{" "}
            differs from the active session incident{" "}
            <span className="font-mono">{incident?.incident_id}</span>. Showing the active correlated incident.
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Compact Entity Summary Bar */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-line bg-surface p-4">
          <div className="text-[11px] font-medium text-slate-400">Primary source IP</div>
          <div className="mt-1 truncate font-mono text-sm font-semibold text-sky-300">
            {loading ? "..." : incident?.attacker_ip || "N/A"}
          </div>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <div className="text-[11px] font-medium text-slate-400">Users involved</div>
          <div className="mt-1 truncate font-mono text-sm font-semibold text-slate-100">
            {loading
              ? "..."
              : incident?.compromised_users?.length
              ? incident.compromised_users.join(", ")
              : "None extracted"}
          </div>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <div className="text-[11px] font-medium text-slate-400">Target hosts</div>
          <div className="mt-1 truncate font-mono text-sm font-semibold text-slate-100">
            {loading
              ? "..."
              : incident?.compromised_hosts?.length
              ? incident.compromised_hosts.join(", ")
              : "None extracted"}
          </div>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <div className="text-[11px] font-medium text-slate-400">Citation linkage</div>
          <div className="mt-1 font-mono text-sm font-semibold text-emerald-300 tabular-nums">
            {loading ? "..." : `${citationPct}%`}
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
            {incident?.evidence_event_ids?.length ?? 0} unique evidence events
          </div>
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="flex rounded-md border border-line bg-canvas p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("narrative")}
          className={cn(
            "flex-1 rounded px-3 py-1.5 text-xs font-medium transition-colors",
            mobileTab === "narrative"
              ? "bg-surface-elevated text-slate-100"
              : "text-slate-400"
          )}
        >
          Narrative ({claims.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("evidence")}
          className={cn(
            "flex-1 rounded px-3 py-1.5 text-xs font-medium transition-colors",
            mobileTab === "evidence"
              ? "bg-surface-elevated text-slate-100"
              : "text-slate-400"
          )}
        >
          Raw Evidence ({rawLogs.length})
        </button>
      </div>

      {/* Master-Detail 2-Pane Investigation Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Pane: AI / Template Narrative Claims */}
        <div
          className={cn(
            "lg:col-span-5 flex flex-col rounded-lg border border-line bg-surface",
            mobileTab !== "narrative" && "hidden lg:flex"
          )}
        >
          <div className="flex items-center justify-between border-b border-line-subtle px-5 py-3.5">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Investigation Narrative
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              Select a claim to inspect receipts
            </span>
          </div>

          <div className="max-h-[600px] flex-1 divide-y divide-line-subtle overflow-y-auto">
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : claims.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No narrative claims available for this incident.
              </div>
            ) : (
              claims.map((claim, idx) => {
                const isSelected = idx === selectedIndex;
                const isVerified =
                  claim.is_verified && claim.evidence_event_ids.length > 0;
                return (
                  <button
                    key={claim.claim_id}
                    type="button"
                    onClick={() => {
                      setSelectedIndex(idx);
                      setMobileTab("evidence");
                    }}
                    className={cn(
                      "relative w-full px-5 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400/60",
                      isSelected
                        ? "bg-sky-500/[0.07]"
                        : "hover:bg-surface-hover/50"
                    )}
                  >
                    {isSelected && (
                      <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-sky-400" />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-sky-400">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {claim.mitre_stage}
                        </Badge>
                      </div>
                      {isVerified ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                          <AlertTriangle className="h-3 w-3" />
                          {claim.evidence_event_ids.length === 0
                            ? "No receipts"
                            : "Unverified"}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-[13px] leading-relaxed text-slate-200">
                      {claim.sentence}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {claim.evidence_event_ids.slice(0, 4).map((evId) => (
                        <span
                          key={evId}
                          className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-sky-300"
                        >
                          {evId}
                        </span>
                      ))}
                      {claim.evidence_event_ids.length > 4 && (
                        <span className="font-mono text-[10px] text-slate-500">
                          +{claim.evidence_event_ids.length - 4} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Prev / Next Claim Bar */}
          {claims.length > 1 && (
            <div className="flex items-center justify-between border-t border-line-subtle px-4 py-2.5 text-xs">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
                disabled={selectedIndex === 0}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </Button>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                {selectedIndex + 1} / {claims.length}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setSelectedIndex((i) => Math.min(claims.length - 1, i + 1))
                }
                disabled={selectedIndex >= claims.length - 1}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>

        {/* Right Pane: Raw Log Evidence Inspector */}
        <div
          className={cn(
            "lg:col-span-7 flex flex-col rounded-lg border border-line bg-surface",
            mobileTab !== "evidence" && "hidden lg:flex"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Original Log Evidence
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={logSource === "live" ? "emerald" : "amber"}
                className="text-[10px]"
              >
                {logSource === "live" ? "Live API" : "Demo fixture"}
              </Badge>
              {activeClaim && (
                <Badge variant="cyan" className="font-mono text-[10px]">
                  {activeClaim.claim_id}
                </Badge>
              )}
            </div>
          </div>

          {activeClaim ? (
            <>
              {/* Active Claim Context */}
              <div className="border-b border-line-subtle bg-canvas/50 px-5 py-3.5 space-y-2">
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  Selected claim
                </div>
                <p className="text-[13px] font-medium leading-relaxed text-slate-100">
                  {activeClaim.sentence}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    Citation validator:{" "}
                    {activeClaim.is_verified &&
                    activeClaim.evidence_event_ids.length > 0 ? (
                      <span className="font-medium text-emerald-300">
                        All {activeClaim.evidence_event_ids.length} cited event IDs exist in dataset
                      </span>
                    ) : (
                      <span className="font-medium text-amber-300">
                        Missing or unverified event ID references
                      </span>
                    )}
                  </span>
                  {activeClaim.evidence_event_ids.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          activeClaim.evidence_event_ids.join(", "),
                          "all-claim-ids"
                        )
                      }
                      className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                    >
                      {copiedId === "all-claim-ids" ? (
                        <>
                          <Check className="h-3 w-3" /> Copied all IDs
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy IDs
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Search Receipts */}
              <div className="flex items-center gap-2 border-b border-line-subtle px-5 py-2.5">
                <Search className="h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={receiptSearch}
                  onChange={(e) => setReceiptSearch(e.target.value)}
                  placeholder="Search within cited raw logs..."
                  aria-label="Search raw evidence logs"
                  className="w-full bg-transparent text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none"
                />
                <span className="shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                  {filteredLogs.length}/{totalMatched}
                </span>
              </div>

              {/* Log Lines */}
              <div className="max-h-[430px] flex-1 overflow-y-auto bg-canvas/60 p-4 space-y-2.5">
                {logsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                  </div>
                ) : filteredLogs.length === 0 ? (
                  <div className="rounded-md border border-line-subtle bg-surface p-8 text-center text-xs text-slate-500">
                    {rawLogs.length === 0
                      ? "No raw log lines found for this claim's cited evidence IDs."
                      : "No raw logs match your search query."}
                  </div>
                ) : (
                  filteredLogs.map((log, idx) => (
                    <div
                      key={`${log.event_id}-${idx}`}
                      className="rounded-md border border-line bg-surface p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-sky-300">
                            {log.event_id}
                          </span>
                          <Badge variant="outline" className="font-mono text-[10px]">
                            {log.log_source}
                          </Badge>
                        </div>
                        <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                          {log.timestamp}
                        </span>
                      </div>

                      <pre className="mt-2 overflow-x-auto rounded border border-line-subtle bg-canvas px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre">
                        {log.raw_text}
                      </pre>

                      <div className="mt-1.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleCopy(log.raw_text, log.event_id)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300"
                        >
                          {copiedId === log.event_id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copy raw line
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Next Step Guidance */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle px-5 py-3 text-xs">
                {nextClaim ? (
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(selectedIndex + 1)}
                    className="inline-flex items-center gap-1.5 font-medium text-sky-400 hover:text-sky-300"
                  >
                    Investigate next stage: {nextClaim.mitre_stage}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <Link
                    href="/replay"
                    className="inline-flex items-center gap-1.5 font-medium text-sky-400 hover:text-sky-300"
                  >
                    All stages reviewed — open attack replay
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <span className="text-[11px] text-slate-500">
                  Evidence lock:{" "}
                  <span
                    className={
                      claims.length > 0 && verifiedCount === claims.length
                        ? "font-medium text-emerald-300"
                        : "font-medium text-amber-300"
                    }
                  >
                    {claims.length > 0 && verifiedCount === claims.length
                      ? "Verified"
                      : "Review needed"}
                  </span>
                </span>
              </div>
            </>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500">
              Select a narrative claim on the left to inspect its raw log receipts.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
