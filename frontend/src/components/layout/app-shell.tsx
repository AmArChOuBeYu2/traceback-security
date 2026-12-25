"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ChevronRight } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Navbar } from "@/components/layout/navbar";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { Badge } from "@/components/ui/badge";
import { isBackendAvailable, resetBackendCache } from "@/lib/api-client";

const routeLabels: Record<string, string> = {
  "/overview": "Dashboard",
  "/analysis": "Analyze Logs",
  "/incidents": "Incidents",
  "/replay": "Attack Replay",
  "/scorecard": "Scorecard",
};

function getBreadcrumb(pathname: string): { label: string; parent?: { href: string; label: string } } {
  if (pathname.startsWith("/incidents/")) {
    const id = pathname.split("/")[2] || "Investigation";
    return {
      label: decodeURIComponent(id),
      parent: { href: "/incidents", label: "Incidents" },
    };
  }
  return { label: routeLabels[pathname] || "Workspace" };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const [engineStatus, setEngineStatus] = useState<"loading" | "ok" | "demo">("loading");
  const [checkingEngine, setCheckingEngine] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const checkHealth = useCallback(async (force = false) => {
    setCheckingEngine(true);
    if (force) resetBackendCache();
    const ok = await isBackendAvailable();
    setEngineStatus(ok ? "ok" : "demo");
    setCheckingEngine(false);
  }, []);

  useEffect(() => {
    checkHealth(false);
  }, [checkHealth, pathname]);

  if (isLanding) {
    return (
      <div className="min-h-screen bg-background text-slate-100">
        <Navbar engineStatus={engineStatus} />
        <main>{children}</main>
      </div>
    );
  }

  const crumb = getBreadcrumb(pathname);

  return (
    <div className="min-h-screen bg-background text-slate-100">
      <Sidebar
        engineStatus={engineStatus}
        onRecheckEngine={() => checkHealth(true)}
        checkingEngine={checkingEngine}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Compact workspace utility header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line-subtle bg-background/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-1.5 text-slate-400 hover:bg-surface hover:text-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <span className="hidden text-slate-500 sm:inline">TRACEBACK</span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-slate-600 sm:inline" />
              {crumb.parent && (
                <>
                  <Link
                    href={crumb.parent.href}
                    className="text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {crumb.parent.label}
                  </Link>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
                </>
              )}
              <span className="truncate font-medium text-slate-100">{crumb.label}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {engineStatus === "demo" && (
              <Badge variant="amber" className="hidden sm:inline-flex">
                Offline Demo Data
              </Badge>
            )}
            <div className="rounded-md border border-line-subtle bg-surface px-2.5 py-1">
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
                    ? "Engine Live"
                    : engineStatus === "demo"
                    ? "Demo Mode"
                    : "Checking"
                }
              />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
