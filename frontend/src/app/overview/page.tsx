"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Filter,
  RefreshCw,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { DataSourcePill } from "@/components/common/data-source-banner";
import { FunnelVisualizer } from "@/components/investigation/funnel-visualizer";
import {
  type CorrelatedIncident,
  type DataSource,
  analyzeLogsWithMeta,
} from "@/lib/api-client";
import { severityBadgeVariant } from "@/lib/utils";

interface DerivedEntityRow {
  entity: string;
  role: string;
  alerts: number;
  highestSeverity: string;
  evidenceEvents: number;
}

export default function OverviewPage() {
  const [incident, setIncident] = useState<CorrelatedIncident | null>(null);
  const [dataSource, setDataSource] = useState<DataSource>("unavailable");
  const [datasetMode, setDatasetMode] = useState<"main" | "heldout" | "upload">("main");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeLogsWithMeta();
      setIncident(res.data);
      setDataSource(res.source);
      setDatasetMode(res.datasetMode);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load investigation overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Derive entity summary strictly from real correlated incident data
  const derivedEntities: DerivedEntityRow[] = useMemo(() => {
    if (!incident) return [];
    const map = new Map<string, DerivedEntityRow>();

    const touch = (entity: string, role: string, sev: string, evCount: number) => {
      if (!entity || entity === "N/A" || entity === "Unknown" || entity === "unspecified-host") return;
      const existing = map.get(entity);
      const sevRank: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1, INFORMATIONAL: 0 };
      if (!existing) {
        map.set(entity, { entity, role, alerts: 1, highestSeverity: sev, evidenceEvents: evCount });
      } else {
        existing.alerts += 1;
        existing.evidenceEvents += evCount;
        if ((sevRank[sev] ?? 0) > (sevRank[existing.highestSeverity] ?? 0)) {
          existing.highestSeverity = sev;
        }
      }
    };

    for (const step of incident.replay_steps || []) {
      const inferredSev =
        step.mitre_technique.includes("T1021") || step.mitre_technique.includes("T1071")
          ? "CRITICAL"
          : "HIGH";
      touch(step.source_entity, "Source entity", inferredSev, step.evidence_event_ids.length);
      touch(step.target_entity, "Target entity", inferredSev, step.evidence_event_ids.length);
    }

    if (incident.attacker_ip && incident.attacker_ip !== "N/A") {
      const row = map.get(incident.attacker_ip);
      if (row) row.role = "Attacker IP";
    }
    for (const h of incident.compromised_hosts || []) {
      const row = map.get(h);
      if (row) row.role = "Compromised host";
    }
    for (const u of incident.compromised_users || []) {
      const row = map.get(u);
      if (row) row.role = "User account";
    }

    return Array.from(map.values()).sort((a, b) => b.alerts - a.alerts || b.evidenceEvents - a.evidenceEvents);
  }, [incident]);

  const totalEvents = incident?.scorecard?.total_raw_events ?? 0;
  const totalAlerts = incident?.scorecard?.alerts_detected ?? 0;
  const incidentsCount = incident?.scorecard?.incidents_correlated ?? 0;
  const reductionPct =
    incident?.scorecard?.noise_reduction_percentage ??
    incident?.scorecard?.event_reduction_percentage ??
    0;
  const citationPct = incident?.scorecard?.citation_accuracy_percentage ?? 0;
  const totalClaims = incident?.narrative?.length ?? 0;
  const verifiedClaims = (incident?.narrative || []).filter(
    (c) => c.is_verified && c.evidence_event_ids.length > 0
  ).length;
  const criticalOrHighCount = useMemo(() => {
    if (!incident) return 0;
    return (incident.replay_steps || []).filter(
      (s) =>
        s.mitre_technique.includes("T1021") ||
        s.mitre_technique.includes("T1071") ||
        s.mitre_technique.includes("T1110") ||
        s.mitre_technique.includes("T1078") ||
        s.mitre_technique.includes("T1548") ||
        s.mitre_technique.includes("T1074")
    ).length;
  }, [incident]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Security Operations Dashboard"
        description="Summary of the active log analysis run, correlated incident activity, entities involved, and citation verification status."
        actions={
          <>
            <DataSourcePill source={dataSource} datasetMode={datasetMode} />
            <Button variant="outline" size="sm" onClick={loadOverview} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button asChild size="sm">
              <Link href="/analysis">
                <Upload className="h-3.5 w-3.5" />
                Analyze logs
              </Link>
            </Button>
          </>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <div className="font-medium">Unable to load analysis summary</div>
            <p className="mt-0.5 text-rose-200/80">{error}</p>
          </div>
        </div>
      )}

      {/* KPI Row — 100% derived from active response */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Events analyzed</span>
            <Activity className="h-4 w-4 text-slate-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {loading ? <Skeleton className="h-8 w-24" /> : totalEvents.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {datasetMode === "upload"
              ? "From uploaded log file"
              : datasetMode === "heldout"
              ? "Held-out evaluation stream"
              : "Active benchmark log stream"}
          </p>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Security findings</span>
            <Filter className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {loading ? <Skeleton className="h-8 w-16" /> : totalAlerts.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {loading
              ? "Loading rule matches..."
              : `${criticalOrHighCount} mapped to MITRE rules`}
          </p>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Correlated incidents</span>
            <ShieldAlert
              className={`h-4 w-4 ${
                incident?.severity === "CRITICAL"
                  ? "text-rose-400"
                  : incident?.severity === "HIGH"
                  ? "text-amber-400"
                  : "text-slate-500"
              }`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {loading ? <Skeleton className="h-8 w-12" /> : incidentsCount}
            </span>
            {!loading && incident && (
              <Badge variant={severityBadgeVariant(incident.severity)}>
                {incident.severity}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {loading ? "Checking..." : `${reductionPct}% raw event reduction`}
          </p>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Citation verification</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {loading ? <Skeleton className="h-8 w-16" /> : `${citationPct}%`}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {loading
              ? "Checking claims..."
              : `${verifiedClaims} of ${totalClaims} claims backed by valid IDs`}
          </p>
        </div>
      </div>

      {/* Main Split: Priority Incident + Funnel */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Priority Incident Card */}
        <div className="xl:col-span-7 flex flex-col justify-between rounded-lg border border-line bg-surface p-5">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : !incident || incidentsCount === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
              <h2 className="mt-3 text-sm font-semibold text-slate-100">
                No correlated incidents detected
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                The active log stream did not match any deterministic threat chain.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href="/analysis">Load another dataset</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={severityBadgeVariant(incident.severity)}>
                      {incident.severity}
                    </Badge>
                    <span className="font-mono text-xs text-slate-400">
                      {incident.incident_id}
                    </span>
                    <span className="text-xs text-slate-500">·</span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      Confidence {Math.round((incident.confidence ?? 0) * 100)}%
                    </span>
                  </div>
                  <Badge variant={citationPct === 100 ? "emerald" : "amber"}>
                    {verifiedClaims}/{totalClaims} claims verified
                  </Badge>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Active investigation
                  </div>
                  <h2 className="text-lg font-semibold text-slate-100">
                    {incident.title}
                  </h2>
                  <p className="text-[13px] leading-relaxed text-slate-400">
                    {incident.narrative?.[0]?.sentence ||
                      `${incident.alert_ids.length} correlated detections referencing ${incident.evidence_event_ids.length} unique raw log events.`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-md border border-line-subtle bg-canvas p-3">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      Primary source
                    </div>
                    <div className="mt-1 truncate font-mono text-xs font-medium text-sky-300" title={incident.attacker_ip}>
                      {incident.attacker_ip || "N/A"}
                    </div>
                  </div>
                  <div className="rounded-md border border-line-subtle bg-canvas p-3">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      Users involved
                    </div>
                    <div className="mt-1 truncate font-mono text-xs font-medium text-slate-200" title={incident.compromised_users.join(", ")}>
                      {incident.compromised_users.length > 0
                        ? incident.compromised_users.join(", ")
                        : "None extracted"}
                    </div>
                  </div>
                  <div className="rounded-md border border-line-subtle bg-canvas p-3">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      Target hosts
                    </div>
                    <div className="mt-1 truncate font-mono text-xs font-medium text-slate-200" title={incident.compromised_hosts.join(", ")}>
                      {incident.compromised_hosts.length > 0
                        ? incident.compromised_hosts.join(", ")
                        : "None extracted"}
                    </div>
                  </div>
                  <div className="rounded-md border border-line-subtle bg-canvas p-3">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      Evidence events
                    </div>
                    <div className="mt-1 font-mono text-xs font-medium text-slate-200 tabular-nums">
                      {incident.evidence_event_ids.length.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-4">
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {incident.start_time} → {incident.end_time}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/replay">Open replay</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href={`/incidents/${incident.incident_id}`}>
                      Investigate incident
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Funnel */}
        <div className="xl:col-span-5">
          <FunnelVisualizer scorecard={incident?.scorecard} loading={loading} />
        </div>
      </div>

      {/* Bottom Split: Entities Observed + Sample Cleared */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7 rounded-lg border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line-subtle px-5 py-3.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Entities Observed in Findings
              </h3>
              <p className="text-xs text-slate-400">
                Derived directly from correlated alert entities
              </p>
            </div>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {derivedEntities.length} entities
            </span>
          </div>

          {loading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : derivedEntities.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500">
              No suspicious entities extracted in the current run.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead>
                  <tr className="border-b border-line-subtle bg-canvas/60 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-2.5">Entity</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5 text-right">Alerts</th>
                    <th className="px-4 py-2.5 text-right">Cited Events</th>
                    <th className="px-5 py-2.5">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {derivedEntities.slice(0, 8).map((row) => (
                    <tr key={row.entity} className="hover:bg-surface-hover/40">
                      <td className="px-5 py-3 font-mono font-medium text-slate-100">
                        {row.entity}
                      </td>
                      <td className="px-4 py-3 text-slate-400">{row.role}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                        {row.alerts}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-300 tabular-nums">
                        {row.evidenceEvents}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={severityBadgeVariant(row.highestSeverity)}>
                          {row.highestSeverity}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="xl:col-span-5 rounded-lg border border-line bg-surface flex flex-col">
          <div className="flex items-center justify-between border-b border-line-subtle px-5 py-3.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Sample Non-Flagged Activity
              </h3>
              <p className="text-xs text-slate-400">
                Background log records not matched by rules
              </p>
            </div>
            <Link
              href="/incidents"
              className="text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              View all
            </Link>
          </div>

          <div className="flex-1 divide-y divide-line-subtle">
            {loading ? (
              <div className="space-y-2 p-5">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : !incident?.cleared_decoys?.length ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500">
                No sample non-flagged records returned.
              </div>
            ) : (
              incident.cleared_decoys.slice(0, 5).map((decoy) => (
                <div key={decoy.event_id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-medium text-slate-200">
                        {decoy.event_id}
                      </span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {decoy.log_source}
                      </Badge>
                    </div>
                    <span className="text-[11px] font-medium text-emerald-300">
                      Cleared
                    </span>
                  </div>
                  <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                    {decoy.description}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
