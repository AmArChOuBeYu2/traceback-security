"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Search,
  Terminal,
  FileText,
} from "lucide-react";
import {
  type NarrativeClaim,
  type RawLogEntry,
  type DataSource,
  fetchRawLogsWithMeta,
} from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NarrativeProps {
  claims: NarrativeClaim[];
  onSelectClaim?: (claim: NarrativeClaim) => void;
}

export function EvidenceNarrative({ claims, onSelectClaim }: NarrativeProps) {
  const [selectedClaimId, setSelectedClaimId] = useState<string>(
    claims[0]?.claim_id || ""
  );
  const [rawLogs, setRawLogs] = useState<RawLogEntry[]>([]);
  const [totalMatched, setTotalMatched] = useState<number>(0);
  const [logSource, setLogSource] = useState<DataSource>("live");
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeClaim =
    claims.find((c) => c.claim_id === selectedClaimId) || claims[0];

  const handleClaimClick = useCallback(
    async (claim: NarrativeClaim) => {
      setSelectedClaimId(claim.claim_id);
      setSearchQuery("");
      onSelectClaim?.(claim);

      if (!claim.evidence_event_ids || claim.evidence_event_ids.length === 0) {
        setRawLogs([]);
        setTotalMatched(0);
        setLoadingLogs(false);
        return;
      }

      setLoadingLogs(true);
      const data = await fetchRawLogsWithMeta(claim.evidence_event_ids, 50);
      setRawLogs(data.logs);
      setTotalMatched(data.total_matched);
      setLogSource(data.source);
      setLoadingLogs(false);
    },
    [onSelectClaim]
  );

  const firstClaimId = claims[0]?.claim_id;
  useEffect(() => {
    if (claims[0]) {
      handleClaimClick(claims[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstClaimId, handleClaimClick]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawLogs;
    return rawLogs.filter(
      (l) =>
        l.event_id.toLowerCase().includes(q) ||
        l.raw_text.toLowerCase().includes(q) ||
        l.log_source.toLowerCase().includes(q)
    );
  }, [rawLogs, searchQuery]);

  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (claims.length === 0) {
    return (
      <div className="rounded-lg border border-line bg-surface p-8 text-center text-xs text-slate-400">
        No narrative claims available for this investigation.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Left: Evidence-Linked Claims */}
      <div className="xl:col-span-6 rounded-lg border border-line bg-surface flex flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line-subtle px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Evidence-Linked Narrative
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {claims.length} claim{claims.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="max-h-[560px] divide-y divide-line-subtle overflow-y-auto">
          {claims.map((claim) => {
            const isSelected = activeClaim?.claim_id === claim.claim_id;
            const isVerified =
              claim.is_verified && claim.evidence_event_ids.length > 0;
            return (
              <button
                key={claim.claim_id}
                type="button"
                onClick={() => handleClaimClick(claim)}
                className={cn(
                  "relative w-full px-5 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400/60",
                  isSelected
                    ? "bg-sky-500/[0.06]"
                    : "hover:bg-surface-hover/60"
                )}
              >
                {isSelected && (
                  <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-sky-400" />
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-sky-400">
                      {claim.claim_id}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {claim.mitre_stage}
                    </Badge>
                  </div>
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 tabular-nums">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {claim.evidence_event_ids.length} verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {claim.evidence_event_ids.length === 0
                        ? "No receipts"
                        : "Unverified"}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-[13px] leading-relaxed text-slate-200">
                  {claim.sentence}
                </p>

                {claim.evidence_event_ids.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {claim.evidence_event_ids.slice(0, 4).map((id) => (
                      <span
                        key={id}
                        className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                      >
                        {id}
                      </span>
                    ))}
                    {claim.evidence_event_ids.length > 4 && (
                      <span className="font-mono text-[10px] text-slate-500">
                        +{claim.evidence_event_ids.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Raw Log Evidence Inspector */}
      <div className="xl:col-span-6 rounded-lg border border-line bg-surface flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Supporting Raw Log Evidence
            </h3>
          </div>
          {activeClaim && (
            <div className="flex items-center gap-2">
              <Badge variant={logSource === "live" ? "emerald" : "amber"} className="text-[10px]">
                {logSource === "live" ? "Live API" : "Demo fixture"}
              </Badge>
              <Badge variant="cyan" className="font-mono text-[10px]">
                {activeClaim.claim_id}
              </Badge>
            </div>
          )}
        </div>

        {/* Receipt Search */}
        <div className="flex items-center gap-2 border-b border-line-subtle bg-canvas/50 px-5 py-2.5">
          <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter receipts by event ID, source, or text..."
            aria-label="Filter raw log receipts"
            className="w-full bg-transparent text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-[11px] text-slate-400 hover:text-slate-200"
            >
              Clear
            </button>
          )}
        </div>

        <div className="max-h-[505px] flex-1 overflow-y-auto bg-canvas/60 p-4 space-y-2.5">
          {loadingLogs ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Retrieving raw log lines from evidence store...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="rounded-md border border-line-subtle bg-surface p-8 text-center text-xs text-slate-500">
              {rawLogs.length === 0
                ? "No raw log lines returned for the selected claim."
                : "No receipts match your filter query."}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-1 text-[11px] text-slate-500 tabular-nums">
                <span>
                  Showing {filteredLogs.length} of {totalMatched} matched event
                  {totalMatched === 1 ? "" : "s"}
                </span>
                {activeClaim && activeClaim.evidence_event_ids.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        activeClaim.evidence_event_ids.join(", "),
                        "all-ids"
                      )
                    }
                    className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                  >
                    {copiedId === "all-ids" ? (
                      <>
                        <Check className="h-3 w-3" /> Copied IDs
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy IDs
                      </>
                    )}
                  </button>
                )}
              </div>

              {filteredLogs.map((log, idx) => (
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
                      onClick={() => copyText(log.raw_text, log.event_id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-sky-300"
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
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
