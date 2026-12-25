"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpDown,
  Award,
  CheckCircle2,
  RefreshCw,
  Search,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { DataSourcePill } from "@/components/common/data-source-banner";
import { FunnelVisualizer } from "@/components/investigation/funnel-visualizer";
import { EvidenceNarrative } from "@/components/investigation/evidence-narrative";
import { ClearedDecoysPanel } from "@/components/investigation/cleared-decoys-panel";
import { InvestigationScorecard } from "@/components/investigation/scorecard-modal";
import {
  type CorrelatedIncident,
  type DataSource,
  analyzeLogsWithMeta,
} from "@/lib/api-client";
import { severityBadgeVariant } from "@/lib/utils";

function inferStepSeverity(mitre: string): "CRITICAL" | "HIGH" | "MEDIUM" {
  if (mitre.includes("T1021") || mitre.includes("T1071")) return "CRITICAL";
  if (mitre.includes("T1110") || mitre.includes("T1078") || mitre.includes("T1548") || mitre.includes("T1074")) return "HIGH";
  return "MEDIUM";
}

export default function IncidentsPage() {
  const [incident, setIncident] = useState<CorrelatedIncident | null>(null);
  const [dataSource, setDataSource] = useState<DataSource>("unavailable");
  const [datasetMode, setDatasetMode] = useState<"main" | "heldout" | "upload">("main");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showScorecard, setShowScorecard] = useState(false);

  // Findings table filter & sort state
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"time_asc" | "time_desc" | "evidence_desc">("time_asc");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeLogsWithMeta();
      setIncident(res.data);
      setDataSource(res.source);
      setDatasetMode(res.datasetMode);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load incident findings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const findings = useMemo(() => {
    if (!incident?.replay_steps) return [];
    const list = incident.replay_steps.map((step, idx) => ({
      ...step,
      severity: inferStepSeverity(step.mitre_technique),
      alertId: incident.alert_ids?.[idx] || `ALT-${step.step_number}`,
      mitreCode: step.mitre_technique.split(" ")[0],
    }));

    const q = search.trim().toLowerCase();
    const filtered = list.filter((item) => {
      if (severityFilter !== "ALL" && item.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.action_summary.toLowerCase().includes(q) ||
        item.mitre_technique.toLowerCase().includes(q) ||
        item.source_entity.toLowerCase().includes(q) ||
        item.target_entity.toLowerCase().includes(q) ||
        item.alertId.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) => {
      if (sortBy === "time_desc") return b.timestamp.localeCompare(a.timestamp);
      if (sortBy === "evidence_desc")
        return b.evidence_event_ids.length - a.evidence_event_ids.length;
      return a.timestamp.localeCompare(b.timestamp);
    });
  }, [incident, search, severityFilter, sortBy]);

  const citationPct = incident?.scorecard?.citation_accuracy_percentage ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Investigation"
        title="Findings & Correlated Incidents"
        description="Browse correlated detections, filter by severity or MITRE technique, inspect linked raw-log receipts, and review non-flagged background records."
        actions={
          <>
            <DataSourcePill source={dataSource} datasetMode={datasetMode} />
            <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowScorecard(true)}
              disabled={!incident?.scorecard}
            >
              <Award className="h-3.5 w-3.5 text-sky-400" />
              Verify receipts
            </Button>
          </>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Correlated Incident Banner */}
      {loading ? (
        <Skeleton className="h-28 w-full rounded-lg" />
      ) : incident && (incident.scorecard?.incidents_correlated ?? 0) > 0 ? (
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-5 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={severityBadgeVariant(incident.severity)}>
                {incident.severity}
              </Badge>
              <span className="font-mono text-xs text-slate-400">
                {incident.incident_id}
              </span>
              <span className="text-xs text-slate-600">·</span>
              <span className="text-xs text-slate-400 tabular-nums">
                Confidence {Math.round((incident.confidence ?? 0) * 100)}%
              </span>
              <Badge variant={citationPct === 100 ? "emerald" : "amber"}>
                <CheckCircle2 className="h-3 w-3" />
                {citationPct}% citations valid
              </Badge>
            </div>
            <h2 className="text-lg font-semibold text-slate-100">
              {incident.title}
            </h2>
            <p className="text-xs text-slate-400">
              Source{" "}
              <span className="font-mono text-sky-300">{incident.attacker_ip}</span>
              {" · "}Hosts:{" "}
              <span className="font-mono text-slate-200">
                {incident.compromised_hosts.length > 0
                  ? incident.compromised_hosts.join(", ")
                  : "None extracted"}
              </span>
              {" · "}Users:{" "}
              <span className="font-mono text-slate-200">
                {incident.compromised_users.length > 0
                  ? incident.compromised_users.join(", ")
                  : "None extracted"}
              </span>
            </p>
          </div>
          <Button asChild size="sm" className="shrink-0">
            <Link href={`/incidents/${incident.incident_id}`}>
              Open investigation
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="rounded-lg border border-line bg-surface p-8 text-center text-xs text-slate-400">
          No correlated incidents detected in the active dataset.
        </div>
      )}

      {/* Searchable, Filterable, Sortable Findings Table */}
      {!loading && incident && (incident.replay_steps?.length ?? 0) > 0 && (
        <section className="rounded-lg border border-line bg-surface">
          <div className="flex flex-col gap-3 border-b border-line-subtle px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Detection Findings
              </h3>
              <p className="text-xs text-slate-400 tabular-nums">
                Showing {findings.length} of {incident.replay_steps.length} correlated detections
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-md border border-line bg-canvas px-2.5 py-1.5">
                <Search className="h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search rule, MITRE, entity..."
                  aria-label="Search findings"
                  className="w-44 bg-transparent text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none sm:w-52"
                />
              </div>

              <div className="inline-flex rounded-md border border-line bg-canvas p-0.5 text-[11px]">
                {["ALL", "CRITICAL", "HIGH"].map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverityFilter(sev)}
                    className={`rounded px-2.5 py-1 font-medium transition-colors ${
                      severityFilter === sev
                        ? "bg-surface-elevated text-sky-300"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {sev === "ALL" ? "All" : sev[0] + sev.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setSortBy((prev) =>
                    prev === "time_asc"
                      ? "time_desc"
                      : prev === "time_desc"
                      ? "evidence_desc"
                      : "time_asc"
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-100"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                {sortBy === "time_asc"
                  ? "Oldest first"
                  : sortBy === "time_desc"
                  ? "Newest first"
                  : "Most evidence"}
              </button>
            </div>
          </div>

          {findings.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500">
              No findings match your current search or severity filter.
            </div>
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-line-subtle bg-canvas text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Severity</th>
                    <th className="px-4 py-2.5">Detection</th>
                    <th className="px-4 py-2.5">MITRE</th>
                    <th className="px-4 py-2.5">Entities</th>
                    <th className="px-4 py-2.5">Timestamp</th>
                    <th className="px-4 py-2.5 text-right">Events</th>
                    <th className="px-5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {findings.map((f) => (
                    <tr
                      key={`${f.alertId}-${f.step_number}`}
                      className="transition-colors hover:bg-surface-hover/50"
                    >
                      <td className="whitespace-nowrap px-5 py-3">
                        <Badge variant={severityBadgeVariant(f.severity)}>
                          {f.severity}
                        </Badge>
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <div className="font-medium text-slate-100">{f.title}</div>
                        <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                          {f.action_summary}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-sky-300">
                        {f.mitreCode}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-300">
                        {f.source_entity} → {f.target_entity}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-400 tabular-nums">
                        {f.timestamp}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                        {f.evidence_event_ids.length}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <Link
                          href={`/incidents/${incident.incident_id}`}
                          className="text-xs font-medium text-sky-400 hover:text-sky-300"
                        >
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Reduction Funnel */}
      <FunnelVisualizer scorecard={incident?.scorecard} loading={loading} />

      {/* Evidence-Linked Narrative & Raw Logs */}
      {incident && !loading && (
        <EvidenceNarrative claims={incident.narrative || []} />
      )}

      {/* Full-width Cleared Sample Events Table (fixed cramped layout!) */}
      {incident && !loading && (
        <ClearedDecoysPanel
          decoys={incident.cleared_decoys || []}
          totalClearedCount={
            incident.scorecard?.raw_events_reduced ??
            incident.scorecard?.decoys_cleared ??
            0
          }
        />
      )}

      {/* Accessible Scorecard Modal Dialog */}
      {showScorecard && incident?.scorecard && (
        <InvestigationScorecard
          scorecard={incident.scorecard}
          onClose={() => setShowScorecard(false)}
          sourceLabel={
            dataSource === "live"
              ? "Measured from live FastAPI /api/analyze run."
              : "Loaded from offline static demo fixture (/demo/incident.json)."
          }
        />
      )}
    </div>
  );
}
