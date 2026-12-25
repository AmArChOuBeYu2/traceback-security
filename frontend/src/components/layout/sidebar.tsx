"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  ShieldAlert,
  Play,
  Award,
  Home,
  RefreshCw,
  X,
} from "lucide-react";
import { Logo } from "@/components/common/logo";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { cn } from "@/lib/utils";

interface NavGroup {
  label: string;
  items: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const navGroups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/overview", label: "Dashboard", icon: LayoutDashboard },
      { href: "/analysis", label: "Analyze Logs", icon: Upload },
    ],
  },
  {
    label: "Investigation",
    items: [
      { href: "/incidents", label: "Incidents", icon: ShieldAlert },
      { href: "/replay", label: "Attack Replay", icon: Play },
    ],
  },
  {
    label: "Verification",
    items: [{ href: "/scorecard", label: "Scorecard", icon: Award }],
  },
];

interface SidebarProps {
  engineStatus: "loading" | "ok" | "demo";
  onRecheckEngine: () => void;
  checkingEngine?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

function SidebarContent({
  engineStatus,
  onRecheckEngine,
  checkingEngine,
  onNavigate,
}: {
  engineStatus: "loading" | "ok" | "demo";
  onRecheckEngine: () => void;
  checkingEngine?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-canvas">
      {/* Brand */}
      <div className="flex h-14 shrink-0 items-center border-b border-line-subtle px-5">
        <Link href="/" onClick={onNavigate} className="focus:outline-none">
          <Logo />
        </Link>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Main navigation">
        {navGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              {group.label}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                    isActive
                      ? "bg-surface-elevated text-slate-100"
                      : "text-slate-400 hover:bg-surface/80 hover:text-slate-200"
                  )}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-sky-400" />
                  )}
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-sky-400" : "text-slate-500"
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Engine Status & Home Footer */}
      <div className="shrink-0 space-y-2 border-t border-line-subtle p-3">
        <div className="rounded-md border border-line-subtle bg-surface px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Engine</span>
            <button
              type="button"
              onClick={onRecheckEngine}
              disabled={checkingEngine}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-400 hover:bg-surface-hover hover:text-slate-200 disabled:opacity-50"
              title="Recheck backend connectivity"
            >
              <RefreshCw className={cn("h-3 w-3", checkingEngine && "animate-spin")} />
              Check
            </button>
          </div>
          <div className="mt-1.5">
            <StatusIndicator
              status={
                engineStatus === "ok"
                  ? "ok"
                  : engineStatus === "demo"
                  ? "idle"
                  : "loading"
              }
              label={
                engineStatus === "ok"
                  ? "Connected"
                  : engineStatus === "demo"
                  ? "Offline demo"
                  : "Checking..."
              }
            />
          </div>
          <p className="mt-1 text-[10px] leading-snug text-slate-500">
            {engineStatus === "ok"
              ? "FastAPI engine reachable"
              : engineStatus === "demo"
              ? "Using local demo fixtures"
              : "Verifying API health"}
          </p>
        </div>

        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-surface hover:text-slate-200"
        >
          <Home className="h-3.5 w-3.5 text-slate-500" />
          Back to overview page
        </Link>
      </div>
    </div>
  );
}

export function Sidebar({
  engineStatus,
  onRecheckEngine,
  checkingEngine,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-line-subtle">
        <SidebarContent
          engineStatus={engineStatus}
          onRecheckEngine={onRecheckEngine}
          checkingEngine={checkingEngine}
        />
      </aside>

      {/* Mobile / Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 flex w-64 max-w-[85vw] flex-col border-r border-line shadow-modal">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3.5 z-10 rounded-md p-1.5 text-slate-400 hover:bg-surface-hover hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent
              engineStatus={engineStatus}
              onRecheckEngine={onRecheckEngine}
              checkingEngine={checkingEngine}
              onNavigate={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  );
}
