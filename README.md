# TwinSense — Ontomorph hackathon scaffold

Every call in this app hits real, schema-verified endpoints from the
`twin-core.json`/`.yaml` spec you uploaded — nothing here is invented. Base
URL and the `X-DTP-API-Key` header were confirmed by inspecting the actual
published `@ontomorph/dtp-sdk` package source, not guessed.

## Setup (5 minutes)

```bash
cp .env.local.example .env.local
# edit .env.local and paste your real hackathon API key
npm install
npm run dev
```

Open http://localhost:3000.

## The one thing to verify FIRST — before anything else

Run this once, with your real key, before touching the UI at all:

```bash
curl -X POST https://api.ontomorph.com/twins/ \
  -H "X-DTP-API-Key: YOUR_KEY_HERE" \
  -H "Content-Type: application/json" \
  -d '{"displayName":"test","personalisationProfile":{"age":30,"sex":"male","heightCm":175,"weightKg":70,"bmi":22.9,"skinTone":"III","ancestry":"test"}}'
```

- **If this returns a twin object** → you're on the right host, start the app.
- **If you get `UNAUTHORIZED`** → your key is likely a sandbox key (`dtp_test_...`).
  Change `ONTOMORPH_BASE_URL` in `.env.local` to `https://sandbox-api.ontomorph.com`
  and retry. This is the single biggest unknown in this whole build — solve it
  before anything else, since every other step depends on this working.

## What's real vs. what to double check

| Feature | Status |
|---|---|
| Twin create/read, event logging | Schema-verified directly from your uploaded spec |
| NEWS2 calculation | Schema-verified — note `consciousness` is a string enum (`alert/voice/pain/unresponsive`), not a number, and `supplementalOxygen` is a boolean |
| Biomarker trends | Request shape confirmed (`loinc_codes` required, comma-separated); response shape was NOT specified in the spec — the UI renders it defensively, add real display once you see a live response |
| Readiness | Real, but it's a **sleep/recovery/activity** score, not organ health — labeled honestly in the UI as such |
| Insights | Path confirmed real; per the SDK's own docs, AI narration may not run on a sandbox-tier key — an empty response here is expected, not a bug |

## Build order if you're short on time

The app is already laid out in this order — do not build ahead of a step
until the one before it actually works against your key:

1. Create twin (Step 1 on the page)
2. Log vitals (Step 2)
3. NEWS2 score (Step 3) — this alone is a complete, demoable story
4. Readiness + insights (Step 4) — cut first if you're out of time

Biomarker trends and the simulation panel (`pk_one_compartment`, `cv_risk`,
etc.) are wired in `lib/ontomorph.ts` and `/api/biomarker-trends` but have no
UI yet — add that last, only if steps 1–4 are solid.
