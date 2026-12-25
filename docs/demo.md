# TRACEBACK Demonstration Guide 🎬

## Objective
Demonstrate how TRACEBACK transforms 50,000+ noisy raw security log lines into a single, evidence-locked attack chain story with interactive replay and receipt verification.

---

## Intended Walkthrough Steps

### Step 1: Landing & Log Ingestion (`/`)
1. Open TRACEBACK in the browser (`http://localhost:3000`).
2. Observe the tagline: *"50,000 log lines. One attacker. Every claim proven."*
3. Click **"Load Sample Dataset"** or **"Start Investigation"** to go to `/analysis`.
4. On `/analysis`, click **"Load 52k Benchmark"**, **"Load Heldout Variant"**, or drag & drop a `.csv`, `.json`, `.jsonl`, or `auth.log` file.

### Step 2: Pipeline Visualizer (`/analysis`)
1. Watch the 5-stage progress visualizer:
   `Parsing & Schema Mapping → Baseline Computation → Deterministic Rule Detection → Cross-Entity Kill-Chain Correlation → Evidence Citation & Verification`
2. Click **"Inspect Incident Receipts"** to navigate to `/incidents/[id]`.

### Step 3: Incident Overview & Funnel (`/incidents`)
1. Inspect the header metric cards:
   - Incident Severity: `CRITICAL`
   - Confidence: `99%`
   - Total Raw Events: `52,149`
   - Raw Event Reduction: `99.71%` live `/api/analyze` (`149` unique evidence IDs) / `98.83%` evaluation harness (`608` flagged events)
2. View the **Noise Reduction Funnel**.
3. Inspect Key Entities:
   - Attacker IP: `198.51.100.42`
   - Compromised Users: `root`, `sysadmin`
   - Compromised Hosts: `prod-bastion-01`, `prod-db-01`

### Step 4: Central Demo Moment — Evidence Receipts (`/incidents` or `/incidents/INC-2026-0841`)
1. In the **Evidence-Locked Narrative** panel, click any claim sentence.
2. Inspect the supporting raw log lines loaded from `/api/logs/raw` (or offline `/demo/logs.json`).
3. Click **Copy Raw** on any receipt line to inspect or share the exact event.

### Step 5: Interactive Attack Replay (`/replay`)
1. Navigate to the **Attack Replay & Graph** view.
2. Click **Play Replay**, **Pause**, **Previous**, **Next**, or click a timeline step to inspect entity transitions and supporting evidence event IDs.

### Step 6: Cleared Decoys Audit (`/incidents`)
1. Review the **"Cleared" Decoys & Benign Traffic Panel** showing sample non-matching operational events.

### Step 7: Scorecard Audit (`/scorecard` or "Verify Receipts" on `/incidents`)
1. Click **"Verify Receipts"** on `/incidents` or navigate to `/scorecard`.
2. Inspect measured benchmark metrics:
   - Citation Linkage Accuracy: `100.0%` (verified on deterministic narrative & benchmark tests)
   - Evaluation Harness Detector Recall: `100.0%` (main & held-out)
   - Evaluation Harness Detector Precision: `74.67%` (main seed 42) / `38.76%` (held-out seed 1337)
   - Explicit Decoy Clearance Rate: `56.50%` (main: 200/354) / `59.63%` (held-out: 350/587)
   - Raw Event Reduction: `98.83%` (main) / `99.26%` (held-out)
