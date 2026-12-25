import type {
  HealthResponse,
  CorrelatedIncident,
  DetectionResponse,
  RawLogEntry,
  Scorecard,
} from "./types";

export type {
  HealthResponse,
  CorrelatedIncident,
  DetectionResponse,
  RawLogEntry,
  Scorecard,
};
export * from "./types";

export type DataSource = "live" | "demo" | "upload" | "unavailable";

export interface DataResult<T> {
  data: T;
  source: DataSource;
  elapsedMs: number;
  datasetMode: "main" | "heldout" | "upload";
}

const ENGINE_URL = process.env.NEXT_PUBLIC_ENGINE_URL || "http://localhost:8000";

// ─── Demo fallback helpers ──────────────────────────────────────
let _demoIncident: CorrelatedIncident | null = null;
let _demoEngine: DetectionResponse | null = null;
let _demoLogs: { total_matched: number; logs: RawLogEntry[] } | null = null;

async function loadDemoIncident(): Promise<CorrelatedIncident> {
  const mode = typeof window !== "undefined" ? sessionStorage.getItem("traceback_mode") : "demo";
  const path = mode === "heldout" ? "/demo/heldout_incident.json" : "/demo/incident.json";
  try {
    const res = await fetch(path);
    return await res.json();
  } catch {
    if (_demoIncident) return _demoIncident;
    const res = await fetch("/demo/incident.json");
    _demoIncident = await res.json();
    return _demoIncident!;
  }
}

async function loadDemoEngine(): Promise<DetectionResponse> {
  if (_demoEngine) return _demoEngine;
  const res = await fetch("/demo/engine_response.json");
  _demoEngine = await res.json();
  return _demoEngine!;
}

async function loadDemoLogs(): Promise<{ total_matched: number; logs: RawLogEntry[] }> {
  if (_demoLogs) return _demoLogs;
  const res = await fetch("/demo/logs.json");
  _demoLogs = await res.json();
  return _demoLogs!;
}

// ─── Backend connectivity ───────────────────────────────────────
let _backendAvailable: boolean | null = null;
let _backendCheckedAt = 0;
const BACKEND_CACHE_TTL_MS = 10_000;

export async function isBackendAvailable(): Promise<boolean> {
  const now = Date.now();
  if (_backendAvailable !== null && now - _backendCheckedAt < BACKEND_CACHE_TTL_MS) {
    return _backendAvailable;
  }
  try {
    const res = await fetch(`${ENGINE_URL}/health`, {
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    _backendAvailable = res.ok;
  } catch {
    _backendAvailable = false;
  }
  _backendCheckedAt = Date.now();
  return _backendAvailable;
}

export function resetBackendCache() {
  _backendAvailable = null;
  _backendCheckedAt = 0;
}

// ─── Health ─────────────────────────────────────────────────────
export async function fetchEngineHealth(): Promise<HealthResponse> {
  try {
    const res = await fetch(`${ENGINE_URL}/health`, {
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(res.statusText);
    return await res.json();
  } catch {
    return { status: "demo", service: "TRACEBACK Engine (Demo Mode)" };
  }
}

function getActiveDatasetMode(datasetName?: string, hasRawLogs?: boolean): "main" | "heldout" | "upload" {
  if (hasRawLogs) return "upload";
  if (datasetName === "benchmark_heldout" || datasetName === "heldout") return "heldout";
  if (typeof window !== "undefined") {
    const m = sessionStorage.getItem("traceback_mode");
    if (m === "heldout") return "heldout";
    if (m === "upload") return "upload";
  }
  return "main";
}

// ─── Analyze Logs (with provenance metadata) ────────────────────
export async function analyzeLogsWithMeta(
  rawLogs?: RawLogEntry[],
  datasetName?: string
): Promise<DataResult<CorrelatedIncident>> {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const hasRaw = Boolean(rawLogs && rawLogs.length > 0);
  const datasetMode = getActiveDatasetMode(datasetName, hasRaw);

  // Preserve uploaded incident across route navigation when explicitly in upload mode
  if (!rawLogs && !datasetName && typeof window !== "undefined") {
    const mode = sessionStorage.getItem("traceback_mode");
    if (mode === "upload") {
      const saved = sessionStorage.getItem("traceback_last_incident");
      if (saved) {
        try {
          const savedSource = (sessionStorage.getItem("traceback_last_source") as DataSource) || "upload";
          const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
          return { data: JSON.parse(saved) as CorrelatedIncident, source: savedSource, elapsedMs: Math.round(elapsed), datasetMode: "upload" };
        } catch {
          sessionStorage.removeItem("traceback_last_incident");
        }
      }
    }
  }

  const resolvedDataset =
    datasetName || (datasetMode === "heldout" ? "benchmark_heldout" : "benchmark_52k");

  const live = await isBackendAvailable();
  if (live) {
    try {
      const body: Record<string, unknown> = {};
      if (hasRaw) {
        body.raw_logs = rawLogs;
      } else {
        body.dataset_name = resolvedDataset;
      }
      const res = await fetch(`${ENGINE_URL}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      if (!res.ok) {
        let errDetail = res.statusText || "Backend request failed";
        try {
          const errJson = await res.json();
          if (errJson?.detail) errDetail = String(errJson.detail);
        } catch {
          // ignore non-json error body
        }
        throw new Error(errDetail);
      }
      const data = (await res.json()) as CorrelatedIncident;
      const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
      return { data, source: "live", elapsedMs: Math.round(elapsed), datasetMode };
    } catch (err) {
      // Do not silently hide errors for custom uploaded files when backend is live
      if (hasRaw) {
        throw err;
      }
      const data = await loadDemoIncident();
      const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
      return { data, source: "demo", elapsedMs: Math.round(elapsed), datasetMode };
    }
  }

  if (hasRaw) {
    throw new Error("Backend engine is offline. Start the FastAPI server on port 8000 to analyze custom uploaded files, or load the offline sample benchmark.");
  }

  const data = await loadDemoIncident();
  const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
  return { data, source: "demo", elapsedMs: Math.round(elapsed), datasetMode };
}

export async function analyzeLogs(
  rawLogs?: RawLogEntry[],
  datasetName?: string
): Promise<CorrelatedIncident> {
  const result = await analyzeLogsWithMeta(rawLogs, datasetName);
  return result.data;
}

// ─── Engine Detect & Correlate ──────────────────────────────────
export async function detectAndCorrelateWithMeta(
  datasetType: string = "main"
): Promise<{ data: DetectionResponse | null; source: DataSource }> {
  const live = await isBackendAvailable();
  if (live) {
    try {
      const res = await fetch(`${ENGINE_URL}/api/engine/detect-and-correlate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataset_type: datasetType }),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(res.statusText);
      return { data: await res.json(), source: "live" };
    } catch {
      // fall through
    }
  }
  // Only the main benchmark fixture exists offline; never mislabel it as held-out
  if (datasetType !== "main") {
    return { data: null, source: "unavailable" };
  }
  return { data: await loadDemoEngine(), source: "demo" };
}

export async function detectAndCorrelate(
  datasetType: string = "main"
): Promise<DetectionResponse> {
  const res = await detectAndCorrelateWithMeta(datasetType);
  if (res.data) return res.data;
  return loadDemoEngine();
}

// ─── Raw Logs ───────────────────────────────────────────────────
export async function fetchRawLogsWithMeta(
  eventIds?: string[],
  limit: number = 50
): Promise<{ total_matched: number; logs: RawLogEntry[]; source: DataSource }> {
  if (Array.isArray(eventIds) && eventIds.length === 0) {
    return { total_matched: 0, logs: [], source: "live" };
  }

  const live = await isBackendAvailable();
  if (live) {
    try {
      const params = new URLSearchParams();
      if (eventIds && eventIds.length > 0) {
        params.set("event_ids", eventIds.join(","));
      }
      params.set("limit", String(limit));
      const res = await fetch(`${ENGINE_URL}/api/logs/raw?${params}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(res.statusText);
      const data = await res.json();
      return { total_matched: data.total_matched, logs: data.logs, source: "live" };
    } catch {
      // fall through to demo fixture
    }
  }

  const demo = await loadDemoLogs();
  if (eventIds && eventIds.length > 0) {
    const idSet = new Set(eventIds);
    const filtered = demo.logs.filter((l) => idSet.has(l.event_id));
    return { total_matched: filtered.length, logs: filtered.slice(0, limit), source: "demo" };
  }
  return { total_matched: demo.logs.length, logs: demo.logs.slice(0, limit), source: "demo" };
}

export async function fetchRawLogs(
  eventIds?: string[],
  limit: number = 50
): Promise<{ total_matched: number; logs: RawLogEntry[] }> {
  const res = await fetchRawLogsWithMeta(eventIds, limit);
  return { total_matched: res.total_matched, logs: res.logs };
}

// ─── Scorecard ──────────────────────────────────────────────────
export async function fetchScorecardWithMeta(): Promise<{ data: Scorecard | null; source: DataSource }> {
  const live = await isBackendAvailable();
  if (live) {
    try {
      const res = await fetch(`${ENGINE_URL}/api/scorecard`, { cache: "no-store" });
      if (!res.ok) throw new Error(res.statusText);
      return { data: await res.json(), source: "live" };
    } catch {
      /* fall through */
    }
  }
  const demo = await loadDemoIncident();
  return { data: demo.scorecard, source: "demo" };
}

export async function fetchScorecard(): Promise<Scorecard | null> {
  const res = await fetchScorecardWithMeta();
  return res.data;
}
