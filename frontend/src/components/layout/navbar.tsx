"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";
import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { StatusIndicator } from "@/components/ui/status-indicator";

const landingLinks = [
  { href: "#workflow", label: "Pipeline" },
  { href: "#evidence", label: "Evidence Model" },
  { href: "#architecture", label: "Architecture" },
  { href: "/overview", label: "Console" },
  { href: "/scorecard", label: "Scorecard" },
];

export function Navbar({
  engineStatus = "loading",
}: {
  engineStatus?: "loading" | "ok" | "demo";
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line-subtle bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0 focus:outline-none">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
          {landingLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[13px] font-medium text-slate-400 transition-colors hover:text-slate-100"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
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
                  ? "Engine live"
                  : engineStatus === "demo"
                  ? "Demo mode"
                  : "Checking"
              }
            />
          </div>
          <Button asChild size="sm">
            <Link href="/analysis">
              Start investigation
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="rounded-md p-2 text-slate-400 hover:bg-surface hover:text-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-line-subtle bg-canvas px-4 py-3 md:hidden">
          <div className="space-y-1">
            {landingLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-md px-3 py-2 text-sm font-medium text-slate-300 hover:bg-surface hover:text-slate-100"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line-subtle pt-3">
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
                  ? "Engine live"
                  : engineStatus === "demo"
                  ? "Demo mode"
                  : "Checking"
              }
            />
            <Button asChild size="sm">
              <Link href="/analysis" onClick={() => setMobileOpen(false)}>
                Open console
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
