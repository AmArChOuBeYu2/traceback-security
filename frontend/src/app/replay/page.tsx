"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Award, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { DataSourcePill } from "@/components/common/data-source-banner";
import { AttackReplayGraph } from "@/components/investigation/attack-replay-graph";
import {
  type CorrelatedIncident,
  type DataSource,
  analyzeLogsWithMeta,
} from "@/lib/api-client";

export default function ReplayPage() {
  const [incident, setIncident] = useState<CorrelatedIncident | null>(null);
  const [dataSource, setDataSource] = useState<DataSource>("unavailable");
  const [datasetMode, setDatasetMode] = useState<"main" | "heldout" | "upload">("main");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReplay = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeLogsWithMeta();
      setIncident(res.data);
      setDataSource(res.source);
      setDatasetMode(res.datasetMode);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load replay sequence.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReplay();
  }, [loadReplay]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Investigation"
        title="Attack Timeline & Replay"
        description="Step through correlated detections chronologically, toggle grouping for repetitive bursts, and inspect underlying raw log evidence at each stage."
        actions={
          <>
            <DataSourcePill source={dataSource} datasetMode={datasetMode} />
            <Button variant="outline" size="sm" onClick={loadReplay} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/incidents">
                <ArrowLeft className="h-3.5 w-3.5" />
                Incidents
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/scorecard">
                <Award className="h-3.5 w-3.5" />
                Scorecard
              </Link>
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

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-96 w-full rounded-lg" />
        </div>
      ) : incident?.replay_steps && incident.replay_steps.length > 0 ? (
        <AttackReplayGraph steps={incident.replay_steps} />
      ) : (
        <div className="rounded-lg border border-line bg-surface p-12 text-center text-xs text-slate-400">
          No attack replay steps were generated for the active dataset.
        </div>
      )}
    </div>
  );
}
