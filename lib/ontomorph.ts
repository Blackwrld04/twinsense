/**
 * Server-only client for the Ontomorph twin-core API.
 *
 * Every shape here is copied directly from the OpenAPI spec you uploaded
 * (twin-core.json), not guessed. Base URL and auth header confirmed from
 * the published @ontomorph/dtp-sdk source (X-DTP-API-Key).
 *
 * This file must never be imported into a client component — it reads
 * ONTOMORPH_API_KEY from process.env, which is only available server-side.
 */

const BASE_URL = process.env.ONTOMORPH_BASE_URL ?? "https://api.ontomorph.com";
const API_KEY = process.env.ONTOMORPH_API_KEY;

class OntomorphError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`Ontomorph API error (${status}): ${JSON.stringify(body)}`);
  }
}

async function request<T>(
  path: string,
  init: { method?: string; body?: unknown; query?: Record<string, string | number> } = {}
): Promise<T> {
  if (!API_KEY) {
    throw new Error(
      "ONTOMORPH_API_KEY is not set. Copy .env.local.example to .env.local and add your hackathon key."
    );
  }

  const url = new URL(BASE_URL + path);
  if (init.query) {
    for (const [k, v] of Object.entries(init.query)) url.searchParams.set(k, String(v));
  }

  // holon_ keys use "Authorization: Bearer"; dtp_test_/dtp_live_ keys use "X-DTP-API-Key".
  // Send both headers — the server will use whichever it recognises and ignore the other.
  const res = await fetch(url.toString(), {
    method: init.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      "Authorization": `Bearer ${API_KEY}`,
      "X-DTP-API-Key": API_KEY,
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });

  const text = await res.text();
  const parsed = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new OntomorphError(res.status, parsed);
  }
  return parsed as T;
}

// ---------------------------------------------------------------------------
// Twins — confirmed schema: POST /twins/, GET /twins/, GET /twins/{id}
// ---------------------------------------------------------------------------

export type Sex = "male" | "female" | "intersex";
export type SkinTone = "I" | "II" | "III" | "IV" | "V" | "VI";

export interface PersonalisationProfile {
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  bmi: number;
  skinTone: SkinTone;
  ancestry: string;
  hairColor?: string;
}

export interface Twin {
  id: string;
  userId: string;
  did: string;
  displayName: string;
  personalisationProfile: PersonalisationProfile;
  manifestRef: string | null;
  vcfBlobRef: string | null;
  createdAt: string;
  updatedAt: string;
}

export function createTwin(displayName: string, personalisationProfile: PersonalisationProfile) {
  return request<{ data: Twin }>("/twins/", {
    method: "POST",
    body: { displayName, personalisationProfile },
  });
}

export function listTwins() {
  return request<{ data: Twin[] }>("/twins/");
}

export function getTwin(id: string) {
  return request<{ data: Twin }>(`/twins/${id}`);
}

// ---------------------------------------------------------------------------
// Events — confirmed schema: POST /twins/{id}/events/
// ---------------------------------------------------------------------------

export interface HealthEventInput {
  eventType: string; // required, e.g. "vital_reading"
  occurredAt: string; // required, ISO date-time
  title: string; // required
  description?: string;
  data?: Record<string, unknown>;
  bodyCoord?: unknown;
  blobRefs?: string[];
  tags?: string[];
  source?: { plugin: string; externalId?: string; rawRef?: string };
}

export interface HealthEvent {
  id: string;
  twinId: string;
  eventType: string;
  occurredAt: string;
  recordedAt: string;
  title: string;
  description?: string;
  data: Record<string, unknown>;
  bodyCoord?: unknown;
  blobRefs?: string[];
  tags?: string[];
  source?: { plugin: string; externalId?: string; rawRef?: string };
}

export function createEvent(twinId: string, event: HealthEventInput) {
  return request<{ data: HealthEvent }>(`/twins/${twinId}/events/`, {
    method: "POST",
    body: event,
  });
}

export function listEvents(twinId: string) {
  return request<{ data: HealthEvent[] }>(`/twins/${twinId}/events/`);
}

// ---------------------------------------------------------------------------
// Biomarker trends — confirmed: GET /twins/{id}/biomarker-trends/?loinc_codes=...
// Required query param is `loinc_codes` (comma-separated, per the spec).
// Response shape isn't specified in the spec (200: {}), so this is typed loose
// on purpose — render defensively, don't assume a shape.
// ---------------------------------------------------------------------------

export function getBiomarkerTrends(twinId: string, loincCodes: string[], windowDays = 90) {
  return request<unknown>(`/twins/${twinId}/biomarker-trends/`, {
    query: { loinc_codes: loincCodes.join(","), window_days: windowDays },
  });
}

// ---------------------------------------------------------------------------
// CDSS — confirmed: POST /v1/cdss/calculate-news2 (pure function, no twin I/O)
// ---------------------------------------------------------------------------

export interface News2Input {
  respiratoryRate: number; // 0-60
  oxygenSaturation: number; // 0-100
  supplementalOxygen: boolean; // NOT a number — confirmed boolean in spec
  spo2Scale?: "scale1" | "scale2";
  temperature: number; // 25-45 (Celsius)
  systolicBP: number; // 30-300
  heartRate: number; // 0-300
  consciousness: "alert" | "voice" | "pain" | "unresponsive"; // AVPU, string enum not numeric
}

export interface News2Result {
  total: number;
  hasSingleParameterScoreOfThree: boolean;
  risk: "low" | "low-medium" | "medium" | "high";
  components: {
    respiratoryRate: number;
    oxygenSaturation: number;
    supplementalOxygen: number;
    systolicBP: number;
    heartRate: number;
    consciousness: number;
    temperature: number;
  };
  escalation: string;
  monitoringFrequency: string;
}

export function calculateNews2(input: News2Input) {
  return request<{ data: News2Result }>("/v1/cdss/calculate-news2", {
    method: "POST",
    body: input,
  });
}

// ---------------------------------------------------------------------------
// Analytics readiness — confirmed: GET /v1/analytics/readiness/{patientId}
// This is a SLEEP/RECOVERY/ACTIVITY score. It is NOT organ-level analytics —
// label it honestly in the UI as "readiness", not "organ health".
// ---------------------------------------------------------------------------

export interface ReadinessResult {
  score: number | null;
  band: "good" | "moderate" | "low" | null;
  components: {
    sleep: number | null;
    recovery: number | null;
    activity: number | null;
  };
  interpretation: string;
}

export function getReadiness(patientId: string) {
  return request<{ data: ReadinessResult }>(`/v1/analytics/readiness/${patientId}`);
}

// ---------------------------------------------------------------------------
// Insights — confirmed path exists: GET /insights/. Response shape wasn't
// specified in the spec, so typed as unknown — render defensively.
// Note: per the SDK's own docs, AI narration may not run on the sandbox host,
// so an empty/thin response here on a dtp_test_ key is expected, not a bug.
// ---------------------------------------------------------------------------

export function getInsights() {
  return request<unknown>("/insights/");
}

// ---------------------------------------------------------------------------
// Simulations — POST /provider/twins/{id}/simulations
// simulationType: "cv_risk" | "weight_bmi" (confirmed from spec)
// parameters shape varies by type — typed loose on purpose.
// ---------------------------------------------------------------------------

export function runSimulation(
  twinId: string,
  simulationType: string,
  parameters: Record<string, unknown>
) {
  return request<unknown>(`/provider/twins/${twinId}/simulations`, {
    method: "POST",
    body: { simulationType, parameters },
  });
}

// ---------------------------------------------------------------------------
// Alert rules — POST /twins/{id}/alert-rules/evaluate
// ruleType: "absolute_threshold", operator: "gte" | "lte", thresholdValue: number
// metricCode: LOINC code or "NEWS2_TOTAL"
// ---------------------------------------------------------------------------

export interface AlertRuleInput {
  ruleType: "absolute_threshold";
  metricCode: string;
  operator: "gte" | "lte" | "gt" | "lt" | "eq";
  thresholdValue: number;
  description?: string;
}

export function evaluateAlertRule(twinId: string, rule: AlertRuleInput) {
  return request<unknown>(`/twins/${twinId}/alert-rules/evaluate`, {
    method: "POST",
    body: rule,
  });
}
