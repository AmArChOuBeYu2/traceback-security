# TRACEBACK 🛡️

![Build Status](https://img.shields.io/badge/build-passing-brightgreen?style=for-the-badge&logo=github)
![Tests](https://img.shields.io/badge/tests-24%2F24%20passing-success?style=for-the-badge&logo=pytest)
![Frontend](https://img.shields.io/badge/Frontend-Next.js%2015%20%7C%20TypeScript-black?style=for-the-badge&logo=nextdotjs)
![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python%203.14-blue?style=for-the-badge&logo=fastapi)
![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

> **Tagline:** "50,000 log lines. One attacker. Every claim proven."

**[🚀 Live Demo — Open TRACEBACK](https://traceeback.vercel.app/)**

**TRACEBACK** turns raw, un-correlated security logs into evidence-linked attack stories. It detects suspicious activity, correlates related events across users, IPs, and hosts, explains multi-stage incidents, and lets security analysts verify narrative claims against exact raw log receipts in real time.

---

## 💥 The Problem

Modern Security Operations Centers (SOCs) face catastrophic alert fatigue:
- **Drowning in Noise**: A medium-sized enterprise generates 50,000+ raw log events per day across Linux auth logs, firewalls, EDR agents, cloud audit streams, and DNS servers.
- **Disconnected Alerts**: Traditional SIEMs trigger isolated alerts (e.g. *"Suspicious login detected"*) without contextual linkage. Analysts must manually cross-reference timestamps, IPs, and hostnames to answer: *Who? Where? When? What happened next? Why are these events connected? What evidence proves this conclusion?*
- **Unreliable LLM Summaries**: Naively feeding raw security logs into an LLM causes severe data leakage, prompt injection vulnerabilities, and hallucinated evidence event IDs that destroy triage trust.

---

## 💡 The Solution

TRACEBACK solves log investigation by introducing a **Deterministic Detection + Entity Correlation + Evidence-Locked Narrative** pipeline:

$$\text{Raw Logs} \longrightarrow \text{Normalization} \longrightarrow \text{Baselines} \longrightarrow \text{Detectors} \longrightarrow \text{Correlation} \longrightarrow \text{Kill-Chain Incident} \longrightarrow \text{Evidence-Locked Narrative} \longrightarrow \text{Validator}$$

Rather than treating single alerts as the unit of work, TRACEBACK treats the **unified kill-chain incident** as the primary unit of investigation.

---

## ⚡ Why TRACEBACK is Different

### 1. Evidence-Locked Narrative
Every factual claim in a TRACEBACK incident story is bound to explicit raw `event_id` receipts. Click any claim sentence — the underlying raw log lines load in the receipt viewer. The built-in **Citation Validator** verifies that every claim has at least one cited event ID and that all cited event IDs exist in the analyzed dataset (empty or fabricated IDs fail verification).

### 2. Cross-Entity Correlation Engine
TRACEBACK connects entities across three dimensions:

$$\text{User} \longleftrightarrow \text{Source IP} \longleftrightarrow \text{Host}$$

It correlates activity across shared entities and maps events to MITRE ATT&CK stages (Initial Access → Privilege Escalation → Lateral Movement → Staging → Exfiltration).

### 3. Auditable Evaluation Harness & Metric Semantics
TRACEBACK programmatically measures evaluation metrics against ground-truth labels in the evaluation harness (`/api/engine/detect-and-correlate`), clearly distinguishing:
- **Raw Event Noise Reduction (98.83% main / 99.26% held-out)**: Compression of 52,149 raw event streams down to flagged evidence event sets (`(total - flagged) / total`). Live `/api/analyze` returns 50 alerts / 149 unique evidence events (`99.71%` reduction).
- **Explicit Decoy Clearance Rate (56.50% main: 200/354 | 59.63% held-out: 350/587)**: Proportion of explicitly labeled benign decoy events evaluated and not flagged by detectors.
- **Detector Recall (100.0%) & Precision (74.67% main / 38.76% held-out)**: Zero missed ground-truth attack events across both synthetic benchmark seeds (`42` and `1337`), reported honestly alongside false-positive counts.

---

## 🌟 Key Features

| Capability | Technical Details |
|---|---|
| **Multi-Format Log Ingestion** | Supports `.csv`, `.json`, `.jsonl`, and `syslog`/`auth.log` formats with automatic layout detection, quote-aware CSV parsing, and error handling. |
| **Deterministic Rule Detectors** | 6 rule detectors covering SSH Brute Force (`T1110`), Success After Failure (`T1078`), Sudo/Mimikatz PrivEsc (`T1548`), SSH Lateral Pivots (`T1021.004`), Data Staging (`T1074`), and DNS Exfiltration (`T1071.004`). |
| **Event Noise Reduction Funnel** | Visually compresses 52,149 raw log events down to 1 primary correlated attack incident story. |
| **Interactive Attack Replay** | Step-by-step playback with Play/Pause/Previous/Next controls, updating entity transition nodes and displaying supporting evidence IDs. |
| **Cleared Decoys Panel** | Displays sample background events not matched by detection rules alongside evaluation-harness decoy clearance metrics. |
| **Offline Demo Mode** | Automatic fallback to static JSON fixtures in `/public/demo/` (`incident.json`, `logs.json`, `engine_response.json`) if backend connectivity fails. |

---

## 🎬 How the Demo Works

```
Load Logs → 5-Stage Pipeline → Noise Funnel (52k→1) → Incident Summary → Attack Replay → Click Claim → Raw Evidence Receipts → Scorecard
```

### Central Demo Moment: *"Every claim has receipts."*
1. Load the benchmark dataset (`52,149` events).
2. Open the Incident Overview (`INC-2026-0841`).
3. Click the claim: *"At 14:02:01 UTC, external threat actor IP 198.51.100.42 launched a high-velocity SSH brute force campaign against prod-bastion-01."*
4. Raw log lines `EV-10001` through `EV-10100` light up in cyan with timestamps, raw text, line numbers, and copy actions.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    A[Security Logs: CSV / JSON / JSONL / Syslog] --> B[Next.js 15 App Router Frontend]
    B -->|REST API Client| C[FastAPI Backend Engine]
    
    subgraph Core Engine
        C --> D[Log Normalizer: app.services.normalizer]
        D --> E[Baseline Engine: app.services.baseline]
        E --> F[Deterministic Detectors: app.services.detectors]
        F --> G[Entity Correlation: app.services.correlator]
        G --> H[Incident Scorer & Replay Builder]
        H --> I[Structured Finding Payload]
        I --> J[AI Narrative Generator]
        J --> K[Citation Validator: app.services.citation_validator]
    end

    K -->|Correlated Incident JSON| B
    B --> L[Interactive Dashboard: Timeline, Entity Graph, Replay, Evidence Viewer, Scorecard]
```

### Layer Descriptions:
1. **Frontend (Next.js 15 / React 19)**: Delivers a responsive dark cybersecurity dashboard with Framer Motion animations, interactive graphs, and claim-to-log highlighting.
2. **Backend Engine (FastAPI / Python 3.14)**: Houses the log normalizer, baseline calculator, rule detectors, kill-chain correlator, and citation validator.
3. **AI Narrative Layer**: Supports OpenRouter (optional), Google Gemini (optional), and deterministic Python template fallback. Consumes structured finding metadata (`finding_id`, `rule_name`, `mitre_technique`, `severity`, `timestamp`, `entities`, `event_count`, `evidence_ids`, `description`); raw `raw_text` log lines are excluded.
4. **Citation Validator**: Cross-checks generated claim evidence IDs against analyzed input event IDs and rejects empty or fabricated citations.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend Framework** | Next.js 15 (App Router) | Client-side routing, static page generation, server components |
| **UI & Styling** | React 19, Tailwind CSS | Cybersecurity dark theme, glassmorphism, responsive grids |
| **Animations** | Framer Motion | Smooth funnel visualizer, step transitions, replay progress |
| **Backend Engine** | Python 3.14, FastAPI, Pydantic v2 | High-performance REST endpoints, schema validation |
| **Data Processing** | Python Standard Library & Dataclasses | Fast log normalization, baseline calculation, regex extraction |
| **Testing** | Pytest (9.1.1), TestClient | 24 passing automated unit & integration tests |
| **Deployment** | Vercel (Frontend), Render (Engine) | Cloud deployment via `vercel.json` and `render.yaml` |

---

## 🔍 Detection Engine

| Detector Rule | MITRE Technique | Input Event Type | Detection Logic | Output Alert |
|---|---|---|---|---|
| **SSH Brute Force** | `T1110` | `ssh_authentication_failure` | $\ge 10$ failed password attempts from single source IP. | `ALT-BRUTE-{IP}` |
| **Success After Failure** | `T1078` | `ssh_authentication_success` | Successful login from IP with $\ge 3$ prior failures. | `ALT-AUTH-SUCCESS-{EVT}` |
| **Privilege Escalation** | `T1548` | `privilege_escalation` | Execution of `sudo:` elevation or `mimikatz` commands. | `ALT-PRIV-ESC-{EVT}` |
| **SSH Lateral Pivot** | `T1021.004` | `ssh_authentication_success` | SSH `publickey` login or access targeting internal `db` host. | `ALT-LAT-MOVE-{EVT}` |
| **Data Staging** | `T1074` | `data_staging` | `mysqldump` execution or archive creation in `/tmp/`. | `ALT-STAGING-{EVT}` |
| **DNS Exfiltration** | `T1071.004` | `dns_tunneling_exfiltration` | DNS `TXT` queries matching suspicious/long exfiltration subdomains. | `ALT-EXFIL-{EVT}` |

*Note: The repo also includes an evaluation-harness detector suite (`engine/detectors/rule_detectors.py`) exposed via `POST /api/engine/detect-and-correlate` for ground-truth Precision/Recall/F1/Decoy Clearance benchmarking.*

---

## 🔗 Correlation Engine

```mermaid
graph LR
    U[User: sysadmin / root] <--> IP[Source IP: 198.51.100.42]
    IP <--> H1[Host: prod-bastion-01]
    H1 <--> H2[Host: prod-db-01]
    H2 <--> C2[Domain: c2-exfil-node.attacker.com]
```

The Evaluation Harness Entity Graph Correlator (`engine/correlation/entity_graph.py`) merges findings strictly when they share concrete entities (IP addresses, hostnames, or user accounts), keeping unrelated decoy activity in separate clusters.

---

## 🔒 Security & Privacy

- **No Raw Log Lines Sent to LLM**: `GeminiNarrativeService._format_findings_payload` sends structured finding metadata only (`finding_id`, `rule_name`, `mitre_technique`, `severity`, `timestamp`, `entities`, `event_count`, `evidence_ids`, `description`). Raw `raw_text` fields are excluded, though extracted entity tokens originate from parsed logs.
- **Reduced Prompt Injection Surface**: Stripping raw log lines reduces exposure to raw-log prompt injection payloads.
- **Secret Isolation**: API keys are backend-only environment variables (`.env.example`), excluded via `.gitignore`.
- **Note on Evaluation Scope**: Citation accuracy of `100.0%` reflects deterministic verification that cited IDs exist in the analyzed input on tested benchmarks and does not constitute a universal guarantee across arbitrary LLM outputs.

---

## 🧪 Testing & Ground Truth Evaluation

### Running Backend Unit Tests

```bash
cd engine
python -m pytest
```

Output:
```text
======================= 24 passed, 1 warning in 18.19s ========================
```

### Held-Out Dataset Evaluation (Variant 2)
To verify the live API pipeline on the held-out dataset:

```bash
cd engine
python -c "
from app.services.dataset_generator import generate_heldout_dataset
from app.services.normalizer import LogNormalizer
from app.services.detectors import DeterministicDetectors
from app.services.correlator import IncidentCorrelator
from app.services.citation_validator import CitationValidator

logs = generate_heldout_dataset()
norm = LogNormalizer.normalize_batch(logs)
alerts, decoys = DeterministicDetectors.analyze_logs(norm)
inc = IncidentCorrelator.correlate_alerts(alerts, len(logs), decoys)
val = CitationValidator.validate_narrative(inc.narrative, logs)

print('Heldout Linkage Accuracy:', inc.scorecard.citation_accuracy_percentage, '%')
print('Validated Claims:', val)
"
```

Output:
```text
Heldout Linkage Accuracy: 100.0 %
Validated Claims: {'CLM-001': True}
```

---

## ⚙️ Local Setup & Installation

### Prerequisites
- **Node.js**: v18.0.0+
- **Python**: v3.11+
- **Git**: Installed

### 1. Clone Repository
```bash
git clone https://github.com/AmArChOuBeYu2/traceback-security.git
cd traceback-security
```

### 2. Backend Engine Setup
```bash
cd engine
python -m venv venv

# Windows:
.\venv\Scripts\activate
# Linux/MacOS:
# source venv/bin/activate

pip install -r requirements.txt
python -m pytest
uvicorn app.main:app --reload --port 8000
```
*Backend runs at `http://localhost:8000`.*

### 3. Frontend Setup
```bash
cd ../frontend
npm install
npm run build
npm run dev
```
*Frontend runs at `http://localhost:3000`.*

---

## 🌐 Environment Variables

Copy `.env.example` to create your local `.env` files:

| Variable | Required | Purpose | Default |
|---|---|---|---|
| `NEXT_PUBLIC_ENGINE_URL` | Yes | API base URL for FastAPI engine | `http://localhost:8000` |
| `OPENROUTER_API_KEY` | Optional | OpenRouter API key (backend-only, priority 1) | `""` |
| `OPENROUTER_MODEL` | Optional | OpenRouter model identifier | `google/gemini-2.0-flash-001` |
| `GEMINI_API_KEY` | Optional | Google AI Studio Gemini API Key (backend-only, priority 2) | `""` (Falls back to deterministic narrative) |
| `PORT` | No | Port for FastAPI backend service | `8000` |
| `ENVIRONMENT` | No | Deployment environment (`development` / `production`) | `development` |
| `CORS_ORIGINS` | No | Allowed CORS origins (comma-separated, `*`, or JSON array) | `http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001` |


---

## 📡 API Reference

### Health Check
- **GET** `/health`
- **Response**: `{"status": "ok", "service": "traceback-engine"}`

### Run Analysis Pipeline
- **POST** `/api/analyze`
- **Request Body**: `{"dataset_name": "benchmark_52k" | "benchmark_heldout"}` or `{"raw_logs": [...]}` (empty `raw_logs: []` returns HTTP 400).
- **Response**: `CorrelatedIncident` JSON schema.

### Query Raw Logs
- **GET** `/api/logs/raw?event_ids=EV-10101,EV-10102`
- **Response**: `{"total_matched": 2, "logs": [...]}`

### Fetch Scorecard
- **GET** `/api/scorecard`
- **Response**: `Scorecard` JSON metrics.

### Evaluation Harness Detection & Correlation
- **POST** `/api/engine/detect-and-correlate`
- **Request Body**: `{"dataset_type": "main" | "heldout"}` (or custom `events`).
- **Response**: `DetectionResponse` JSON with findings, incidents, cleared activities, and ground-truth `evaluation_metrics`.

---

## 📁 Repository Structure

```text
traceback-security/
├── frontend/                     # Next.js 15 React Web Application
│   ├── src/
│   │   ├── app/                  # App Router (/, /analysis, /overview, /incidents, /incidents/[id], /replay, /scorecard)
│   │   ├── components/           # UI components (funnel, narrative, replay graph, scorecard)
│   │   └── lib/                  # API client with automatic offline demo fallback
│   ├── public/demo/              # Cached static JSON fixtures for offline demo mode
│   ├── package.json
│   ├── tailwind.config.ts
│   └── vercel.json               # Vercel deployment spec
├── engine/                       # FastAPI Python Security Investigation Engine
│   ├── app/
│   │   ├── api/                  # REST API Endpoints (/health, /api/analyze, /api/incidents, /api/logs/raw, /api/scorecard)
│   │   ├── core/                 # Config & settings
│   │   ├── models/               # Pydantic schemas (event, alert, incident, scorecard)
│   │   ├── services/             # Normalizer, Baseline, Detectors, Correlator, Citation Validator, Narrative
│   │   └── main.py               # FastAPI application entrypoint
│   ├── api/                      # Evaluation harness router (/api/engine/detect-and-correlate)
│   ├── detectors/                # Evaluation harness 6-detector suite
│   ├── correlation/              # Entity graph correlator, scorer, cleared activity handler
│   ├── evaluation/               # Ground-truth evaluation harness
│   ├── tests/                    # 24/24 passing Pytest unit & integration test suite
│   ├── Procfile                  # Render start command
│   ├── render.yaml               # Render cloud deployment spec
│   └── requirements.txt
├── docs/                         # Architecture, Demo Guides & Screenshots
│   ├── architecture.md
│   └── demo.md
├── .env.example                  # Environment variable reference template
├── .gitignore                    # Secrets & artifact exclusion list
└── README.md                     # Official project documentation
```

---

## 📸 Screenshots

Real screenshots captured from the running Next.js production build connected to the live FastAPI engine:

- [Landing Page (`docs/screenshots/landing.png`)](docs/screenshots/landing.png)
- [Log Ingestion & Pipeline (`docs/screenshots/analysis.png`)](docs/screenshots/analysis.png)
- [SOC Overview (`docs/screenshots/overview.png`)](docs/screenshots/overview.png)
- [Correlated Incidents & Funnel (`docs/screenshots/incidents.png`)](docs/screenshots/incidents.png)
- [Evidence-Locked Narrative & Raw Receipts (`docs/screenshots/narrative.png`)](docs/screenshots/narrative.png)
- [Attack Replay Visualizer (`docs/screenshots/replay.png`)](docs/screenshots/replay.png)
- [Ground-Truth Evaluation Scorecard (`docs/screenshots/scorecard.png`)](docs/screenshots/scorecard.png)

---

## ⚠️ Limitations & Future Scope

### Current Limitations
- **Log Scope**: Optimized for Linux authentication syslog, EDR process events, AWS CloudTrail, and DNS query logs.
- **Batch Processing**: Current engine operates on batch log arrays; streaming ingestion requires a message broker.

### Future Roadmap
- [ ] **Streaming Ingestion**: Apache Kafka & AWS Kinesis integration for real-time log streaming.
- [ ] **SIEM Connectors**: Native connectors for Splunk, Datadog, and Microsoft Sentinel.
- [ ] **Learned Baselines**: Machine learning anomaly detection for dynamic seasonal baseline thresholds.
- [ ] **Automated Containment**: One-click AWS IAM credential revocation & IP firewall blocking.

---

## 🤝 AI-Assisted Development Disclosure

This project was developed with AI-assisted engineering tools (Google Antigravity / Gemini 3.6 Flash / Claude). AI was utilized to accelerate full-stack scaffolding, component creation, test suite implementation, and documentation. The security detection rules, correlator architecture, citation validator, and product design were engineered and verified against automated unit tests.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## 🎯 Conclusion

TRACEBACK is built around one single principle:

> **"If the system says an attack happened, the analyst should be able to inspect the evidence that proves it."**
