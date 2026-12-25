"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileCode2,
  Filter,
  GitBranch,
  Lock,
  Shield,
  ShieldAlert,
  Terminal,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const pipelineStages = [
  {
    num: "01",
    title: "Parse & normalize",
    desc: "Ingests CSV, JSON, JSONL, and syslog lines into structured fields for users, IPs, hosts, and actions.",
    icon: Database,
  },
  {
    num: "02",
    title: "Baseline & detect",
    desc: "Executes six deterministic rules mapped to MITRE ATT&CK tactics covering brute force through DNS exfiltration.",
    icon: ShieldAlert,
  },
  {
    num: "03",
    title: "Correlate entities",
    desc: "Links related findings across shared users, source IPs, and hosts into a chronological incident view.",
    icon: GitBranch,
  },
  {
    num: "04",
    title: "Cite & verify",
    desc: "Attaches explicit event IDs to each narrative claim and rejects empty or nonexistent citations.",
    icon: CheckCircle2,
  },
];

// Illustrative preview derived from the bundled 52k benchmark sample
const previewClaims = [
  {
    id: "CLM-001",
    stage: "Initial Access · T1110",
    time: "14:02:01 UTC",
    claim:
      "100 failed SSH authentication attempts originated from 198.51.100.42 targeting the invalid admin account.",
    evidenceIds: ["EV-100001", "EV-100002"],
    logs: [
      {
        id: "EV-100001",
        source: "auth_syslog",
        raw: "sshd[4912]: Failed password for invalid user admin from 198.51.100.42 port 50001 ssh2",
      },
      {
        id: "EV-100002",
        source: "auth_syslog",
        raw: "sshd[4912]: Failed password for invalid user admin from 198.51.100.42 port 50002 ssh2",
      },
    ],
  },
  {
    id: "CLM-002",
    stage: "Valid Accounts · T1078",
    time: "14:03:15 UTC",
    claim:
      "Successful SSH login by sysadmin from 198.51.100.42 on prod-bastion-01 immediately following 100 failures.",
    evidenceIds: ["EV-100100", "EV-10101"],
    logs: [
      {
        id: "EV-100100",
        source: "auth_syslog",
        raw: "sshd[4912]: Failed password for invalid user admin from 198.51.100.42 port 50100 ssh2",
      },
      {
        id: "EV-10101",
        source: "auth_syslog",
        raw: "sshd[4915]: Accepted password for sysadmin from 198.51.100.42 port 50101 ssh2 on host prod-bastion-01",
      },
    ],
  },
  {
    id: "CLM-005",
    stage: "Lateral Movement · T1021.004",
    time: "14:06:22 UTC",
    claim:
      "Public-key SSH lateral pivot authenticated as root from 192.168.1.45 onto database host prod-db-01.",
    evidenceIds: ["EV-10104"],
    logs: [
      {
        id: "EV-10104",
        source: "auth_syslog",
        raw: "sshd[8812]: Accepted publickey for root from 192.168.1.45 (prod-bastion-01) port 42100 ssh2 on host prod-db-01",
      },
    ],
  },
  {
    id: "CLM-007",
    stage: "Data Staged · T1074",
    time: "14:08:11 UTC",
    claim:
      "Archive /tmp/customer_vault.dump (400 MB) created on prod-db-01 following mysqldump execution.",
    evidenceIds: ["EV-10105", "EV-10106"],
    logs: [
      {
        id: "EV-10105",
        source: "edr",
        raw: "process_creation host=prod-db-01 parent=sshd process=/usr/bin/mysqldump cmd='mysqldump -u root --all-databases > /tmp/customer_vault.dump' pid=8890",
      },
      {
        id: "EV-10106",
        source: "edr",
        raw: "file_creation host=prod-db-01 filepath=/tmp/customer_vault.dump size=419430400 sha256=a4f102c98b...",
      },
    ],
  },
];

export default function LandingPage() {
  const [activeClaimIdx, setActiveClaimIdx] = useState(0);
  const currentClaim = previewClaims[activeClaimIdx];

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative border-b border-line-subtle bg-subtle-grid">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-slate-300">
                <Shield className="h-3.5 w-3.5 text-sky-400" />
                Evidence-linked security log investigation
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-5xl sm:leading-[1.12]">
                Turn raw security logs into{" "}
                <span className="text-sky-400">verifiable attack stories.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-400">
                TRACEBACK runs deterministic rules over high-volume logs, correlates related activity into a unified incident, and links every narrative claim to the exact raw log line that supports it.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link href="/analysis">
                    <Upload className="h-4 w-4" />
                    Start investigation
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/overview">
                    Open console
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="lg">
                  <Link href="/incidents/INC-2026-0841">Inspect sample receipts</Link>
                </Button>
              </div>
            </div>

            {/* Restrained Benchmark Summary Card */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-line bg-surface shadow-panel">
                <div className="flex items-center justify-between border-b border-line-subtle px-5 py-3.5">
                  <span className="text-xs font-semibold text-slate-200">
                    Main Benchmark Summary
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    Synthetic seed 42
                  </Badge>
                </div>

                <div className="divide-y divide-line-subtle px-5">
                  <div className="flex items-center justify-between py-3.5">
                    <div>
                      <div className="text-xs font-medium text-slate-300">Raw events ingested</div>
                      <div className="text-[11px] text-slate-500">Auth, EDR, DNS, firewall, web</div>
                    </div>
                    <span className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                      52,149
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3.5">
                    <div>
                      <div className="text-xs font-medium text-slate-300">Harness event reduction</div>
                      <div className="text-[11px] text-slate-500">(total - flagged) / total</div>
                    </div>
                    <span className="font-mono text-base font-semibold text-sky-300 tabular-nums">
                      98.83%
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3.5">
                    <div>
                      <div className="text-xs font-medium text-slate-300">Detector recall / precision</div>
                      <div className="text-[11px] text-slate-500">454 TP · 154 FP · 0 FN</div>
                    </div>
                    <span className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                      100% / 74.67%
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3.5">
                    <div>
                      <div className="text-xs font-medium text-slate-300">Explicit decoy clearance</div>
                      <div className="text-[11px] text-slate-500">200 of 354 labeled decoys</div>
                    </div>
                    <span className="font-mono text-base font-semibold text-emerald-300 tabular-nums">
                      56.50%
                    </span>
                  </div>
                </div>

                <div className="border-t border-line-subtle px-5 py-3 text-[11px] text-slate-500">
                  Measured on bundled evaluation harness.{" "}
                  <Link href="/scorecard" className="text-sky-400 hover:underline">
                    View full scorecard
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pipeline */}
      <section id="workflow" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-sky-400">
            Pipeline
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Four deterministic stages from log stream to verified story
          </h2>
          <p className="text-sm leading-relaxed text-slate-400">
            Every alert originates from deterministic Python detection rules rather than unverified LLM guesses.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pipelineStages.map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.num}
                className="rounded-lg border border-line bg-surface p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {stage.num}
                  </span>
                  <Icon className="h-4 w-4 text-sky-400" />
                </div>
                <h3 className="text-sm font-semibold text-slate-100">
                  {stage.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-400">
                  {stage.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Evidence Model Preview */}
      <section
        id="evidence"
        className="border-y border-line-subtle bg-canvas/60"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-sky-400">
                Evidence Model
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
                Every claim links directly to its source event IDs
              </h2>
              <p className="text-sm text-slate-400">
                Select a claim below to inspect the corresponding benchmark log lines.
              </p>
            </div>
            <Badge variant="outline" className="self-start sm:self-auto">
              Interactive preview · Sample benchmark data
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-lg border border-line bg-surface divide-y divide-line-subtle overflow-hidden">
              {previewClaims.map((item, idx) => {
                const selected = idx === activeClaimIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveClaimIdx(idx)}
                    className={cn(
                      "relative w-full px-5 py-4 text-left transition-colors",
                      selected ? "bg-sky-500/[0.07]" : "hover:bg-surface-hover/50"
                    )}
                  >
                    {selected && (
                      <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-sky-400" />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-sky-300">{item.stage}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {item.time}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                      {item.claim}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.evidenceIds.map((ev) => (
                        <span
                          key={ev}
                          className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-6 rounded-lg border border-line bg-surface flex flex-col">
              <div className="flex items-center justify-between border-b border-line-subtle px-5 py-3.5">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  Raw log receipt viewer
                </span>
                <Badge variant="emerald" className="text-[10px]">
                  <CheckCircle2 className="h-3 w-3" />
                  Sample verified
                </Badge>
              </div>
              <div className="flex-1 space-y-3 bg-canvas/60 p-5">
                {currentClaim.logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-md border border-line bg-surface p-3.5"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="font-semibold text-sky-300">{log.id}</span>
                      <span className="text-slate-500">{log.source}</span>
                    </div>
                    <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre">
                      {log.raw}
                    </pre>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-line-subtle px-5 py-3 text-xs text-slate-400">
                <span>Sample ID: {currentClaim.id}</span>
                <Link
                  href="/incidents/INC-2026-0841"
                  className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300"
                >
                  Open full investigation
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture / Trust */}
      <section
        id="architecture"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-sky-400">
              Trust Architecture
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
              AI summarizes findings. Code controls the evidence.
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              When an optional LLM provider (OpenRouter or Gemini) is configured on the backend, TRACEBACK passes structured finding metadata only and excludes raw log text. If no key is configured, a deterministic template narrative runs automatically.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-line bg-surface p-5 space-y-2">
              <Filter className="h-4 w-4 text-sky-400" />
              <h3 className="text-sm font-semibold text-slate-100">
                No raw logs to LLM
              </h3>
              <p className="text-xs leading-relaxed text-slate-400">
                Only finding IDs, rule names, MITRE IDs, timestamps, counts, and event IDs are serialized.
              </p>
            </div>
            <div className="rounded-lg border border-line bg-surface p-5 space-y-2">
              <Lock className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-100">
                Citation validator
              </h3>
              <p className="text-xs leading-relaxed text-slate-400">
                Checks every cited event ID against the analyzed dataset and rejects empty or missing references.
              </p>
            </div>
            <div className="rounded-lg border border-line bg-surface p-5 space-y-2">
              <FileCode2 className="h-4 w-4 text-slate-300" />
              <h3 className="text-sm font-semibold text-slate-100">
                Offline fallback
              </h3>
              <p className="text-xs leading-relaxed text-slate-400">
                Clearly labeled static demo fixtures keep the investigation console usable if the API is unreachable.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line-subtle bg-canvas">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <span className="font-semibold tracking-wider text-slate-200">
              TRACEBACK
            </span>{" "}
            — Evidence-linked security log investigation platform.
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/overview" className="hover:text-slate-200">Dashboard</Link>
            <Link href="/analysis" className="hover:text-slate-200">Analyze</Link>
            <Link href="/incidents" className="hover:text-slate-200">Incidents</Link>
            <Link href="/replay" className="hover:text-slate-200">Replay</Link>
            <Link href="/scorecard" className="hover:text-slate-200">Scorecard</Link>
            <a
              href="https://github.com/AmArChOuBeYu2/traceback-security"
              target="_blank"
              rel="noreferrer"
              className="text-sky-400 hover:text-sky-300"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
