import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function formatStage(raw: string): string {
  return raw
    .replace(/^\d+_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function severityColor(severity: string): string {
  switch (severity.toUpperCase()) {
    case "CRITICAL": return "text-rose-400";
    case "HIGH": return "text-amber-400";
    case "MEDIUM": return "text-sky-400";
    case "LOW": return "text-emerald-400";
    default: return "text-slate-400";
  }
}

export function severityBg(severity: string): string {
  switch (severity.toUpperCase()) {
    case "CRITICAL": return "bg-rose-500/10 border-rose-500/30 text-rose-300";
    case "HIGH": return "bg-amber-500/10 border-amber-500/30 text-amber-300";
    case "MEDIUM": return "bg-sky-500/10 border-sky-500/25 text-sky-300";
    case "LOW": return "bg-emerald-500/10 border-emerald-500/25 text-emerald-300";
    default: return "bg-surface-elevated border-line text-slate-400";
  }
}

export function severityBadgeVariant(severity: string): "red" | "amber" | "cyan" | "emerald" | "default" {
  switch ((severity || "").toUpperCase()) {
    case "CRITICAL": return "red";
    case "HIGH": return "amber";
    case "MEDIUM": return "cyan";
    case "LOW": return "emerald";
    default: return "default";
  }
}
