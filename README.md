# TwinSense — Continuous Sepsis Surveillance via Deterministic Digital Twin State Machines

Translating multi-parameter vital sign drift into automated, server-side NEWS2 clinical alerts before patient collapse.

---

## Executive Summary

Sepsis creeps in through subtle, multi-parameter vital sign drift that busy clinical teams often miss across isolated charts. TwinSense converts raw biometric telemetry into an active, event-driven digital twin on the **Ontomorph Engine**.

Every vital reading is evaluated in real time against the **UK Royal College of Physicians' validated NEWS2** (National Early Warning Score 2) algorithm via stateless CDSS endpoints. The moment combined risk crosses clinical thresholds (**NEWS2 ≥ 5**), the platform automatically triggers server-side alert escalations — providing audit-ready clinical surveillance without relying on black-box guesswork.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router, Server-Side API Proxying) |
| Language | TypeScript |
| Styling | Tailwind CSS (Dark-Mode Slate Theme) |
| Engine | Ontomorph Twin Core API & CDSS Services |
| Auth | X-DTP-API-Key (proxy-handled server-side for browser security) |

---

## Verified Integration Footprint

| Feature | Endpoint / Spec Path | Status |
|---|---|---|
| Twin Initialization | `POST /twins/` | ✅ Verified — Demographics & state initialization |
| Telemetry Write | `POST /twins/{id}/events/` | ✅ Verified — LOINC-standardized event history |
| NEWS2 CDSS | `POST /v1/cdss/calculate-news2` | ✅ Verified — Enums: `consciousness` (alert\|voice\|pain\|unresponsive), `supplementalOxygen` (boolean) |
| Alert Rules Engine | `POST /twins/{id}/alert-rules/` | ✅ Verified — Server-side thresholding (≥ 5) |
| Biomarker Trends | `GET /twins/{id}/biomarker-trends/` | ✅ Verified — Requires `loinc_codes` param |
| System Readiness | `GET /v1/analytics/readiness/{id}` | ✅ Verified — Sleep / Recovery / Activity index |
| AI Insights | `GET /insights/` | ✅ Verified — Rendered defensively (Sandbox tier limited) |

---

## Quickstart (5 Minutes)

### 1. Environment Configuration

Clone the repository, create your local environment file, and add your hackathon API key:

```bash
cp .env.local.example .env.local
```

Inside `.env.local`:

```bash
ONTOMORPH_API_KEY=your_real_api_key_here
ONTOMORPH_BASE_URL=https://api.ontomorph.com
```

### 2. Sanity Check — Execute Before Running UI

Verify your API key and base URL against the live engine before launching the dev server:

```bash
curl -X POST https://api.ontomorph.com/twins/ \
  -H "X-DTP-API-Key: YOUR_API_KEY_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "displayName": "Test Patient",
    "personalisationProfile": {
      "age": 42,
      "sex": "male",
      "heightCm": 178,
      "weightKg": 75,
      "bmi": 23.7,
      "skinTone": "III",
      "ancestry": "european"
    }
  }'
```

**Troubleshooting:**
- **Twin object returned** → you're on the right host, proceed to step 3.
- **`UNAUTHORIZED` response** → your key is likely a sandbox key (`dtp_test_...`). Update `ONTOMORPH_BASE_URL` in `.env.local` to `https://sandbox-api.ontomorph.com` and retry.

### 3. Install & Launch

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Application Architecture & Telemetry Pipeline

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Next.js Client                                │
│         Dashboard • Telemetry Logger • NEWS2 Score Card • Trends        │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ Proxy (Server-side API Key)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       Ontomorph Twin Platform                           │
│                                                                         │
│  [1] POST /twins/                  ──► Initialize Twin ID               │
│  [2] POST /twins/{id}/events/      ──► Log 7 LOINC Vitals              │
│  [3] POST /v1/cdss/calculate-news2 ──► Calculate Deterministic Score   │
│  [4] POST /twins/{id}/events/      ──► Persist NEWS2_TOTAL Metric      │
│  [5] POST /alert-rules/evaluate    ──► Server-side Escalation (≥ 5)   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Progressive Build Pipeline

To guarantee a fully functional, demoable product under strict deadlines, execution follows this strict sequence:

1. **Twin Initialization** (`POST /twins/`) — Establishes the core patient entity and returns an active `twin_id`.
2. **Telemetry Ingestion** (`POST /twins/{id}/events/`) — Accepts the 7 NEWS2 vital parameters as standardized event streams.
3. **CDSS Score Calculation** (`POST /v1/cdss/calculate-news2`) — Passes vitals to the pure-function CDSS engine and writes the aggregate `NEWS2_TOTAL` score back to the twin timeline. *(Core story complete.)*
4. **Automated Escalation & Analytics** — Evaluates engine alert rules and renders readiness and recovery snapshots.

---

## Page Map

| Route | Description |
|---|---|
| `/` | Landing page & high-level clinical overview |
| `/dashboard` | Live clinical telemetry station & 3-column bento workspace |
| `/how-it-works` | Deterministic state machine architecture & NEWS2 standard guide |
| `/about-us` | Engineering principles, CDSS verification, and mission |
| `/who-is-it-for` | Stakeholder clinical impact (Nurses, ICU Teams, CMOs) |

---

## 🩺 Clinical Validation Note

All clinical calculations use the **official UK Royal College of Physicians NEWS2 algorithm**. TwinSense deliberately avoids non-deterministic "black-box" predictions for deterioration scoring to ensure full audit compliance and clinician trust.
