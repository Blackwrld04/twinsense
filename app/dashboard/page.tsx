"use client";

import { useState, useCallback, useEffect } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";

// ─── helpers ──────────────────────────────────────────────────────────────────

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  const json = await res.json();
  if (!res.ok) {
    // Surface the most useful error text available
    const msg = json?.error?.message ?? json?.error ?? json?.detail ?? `${path} failed (${res.status})`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return json;
}

// Single source of truth for risk/status → color. Every card that shows a
// risk band, score, or pill pulls from this instead of its own ternary.
const STATUS_STYLE: Record<string, { color: string; bg: string }> = {
  low:          { color: "var(--teal)",  bg: "var(--teal-dim)" },
  good:         { color: "var(--teal)",  bg: "var(--good-dim)" },
  "low-medium": { color: "var(--amber)", bg: "var(--amber-bg)" },
  medium:       { color: "var(--amber)", bg: "var(--amber-bg)" },
  moderate:     { color: "var(--amber)", bg: "var(--warn-dim)" },
  warn:         { color: "var(--amber)", bg: "var(--warn-dim)" },
  high:         { color: "var(--red)",   bg: "var(--red-dim)" },
  bad:          { color: "var(--red)",   bg: "var(--bad-dim)" },
};
function statusStyle(v?: string | null) {
  if (!v) return { color: "var(--dimmed)", bg: "var(--surface-2)" };
  return STATUS_STYLE[v.toLowerCase()] ?? { color: "var(--dimmed)", bg: "var(--surface-2)" };
}

const LOINC_OPTIONS = [
  { code: "8867-4",  label: "Heart rate (bpm)" },
  { code: "9279-1",  label: "Respiratory rate (br/min)" },
  { code: "59408-5", label: "SpO₂ (%)" },
  { code: "8310-5",  label: "Body temperature (°C)" },
  { code: "8480-6",  label: "Systolic BP (mmHg)" },
  { code: "29463-7", label: "Body weight (kg)" },
];

const SIM_TYPES = ["weight_bmi", "bp_trajectory", "cv_risk", "ldl_trajectory", "hba1c_trajectory"];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

function formatLabel(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, s => s.toUpperCase())
    .trim();
}

function formatValue(v: any): string {
  if (v == null) return "—";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : v.toFixed(1);
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return `${v.length} item${v.length === 1 ? "" : "s"}`;
  return "";
}

// Unwraps common API envelope shapes ({ data: ... }, { results: ... }, etc.)
function unwrap(raw: any, keys: string[]) {
  for (const k of keys) if (raw?.[k] !== undefined) return raw[k];
  return raw;
}

// ─── sub-components ───────────────────────────────────────────────────────────

function DCard({ title, icon, children }: { title: string; icon?: string; children: React.ReactNode }) {
  return (
    <div className="d-card">
      <div className="d-card-title">
        <span className="d-card-icon">{icon}</span>
        {title}
      </div>
      {children}
    </div>
  );
}

function DField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="d-field">
      <label className="d-label">{label}</label>
      {children}
    </div>
  );
}

function StatusPill({ value }: { value: string }) {
  const { color, bg } = statusStyle(value);
  return (
    <span className="d-pill" style={{ color, borderColor: color, background: bg }}>
      {value.toUpperCase()}
    </span>
  );
}

function Skeleton({ lines = 3, height = 14 }: { lines?: number; height?: number }) {
  return (
    <div className="d-skel-group">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="d-skel" style={{ height, width: i === lines - 1 ? "60%" : "100%" }} />
      ))}
    </div>
  );
}

// Generic label/value fallback — used whenever a response shape doesn't
// match the fields a card expects. Never falls back to raw JSON.
function KeyValueGrid({ data }: { data: Record<string, any> }) {
  const entries = Object.entries(data ?? {}).filter(([, v]) => typeof v !== "object" || v == null);
  if (!entries.length) return <div className="d-empty">No details available.</div>;
  return (
    <div className="d-components">
      {entries.map(([k, v]) => (
        <div key={k} className="d-component-row">
          <span className="d-header-muted">{formatLabel(k)}</span>
          <span style={{ fontWeight: 600 }}>{formatValue(v)}</span>
        </div>
      ))}
    </div>
  );
}

function InsightsView({ raw }: { raw: any }) {
  const items = unwrap(raw, ["data", "insights", "results"]);

  if (Array.isArray(items) && items.length) {
    return (
      <div className="d-insight-list">
        {items.map((item, i) => {
          if (typeof item === "string") {
            return (
              <div key={i} className="d-insight-item">
                <span className="d-insight-dot" />
                <p className="d-insight-body" style={{ marginTop: 0 }}>{item}</p>
              </div>
            );
          }
          const title = item?.title ?? item?.heading ?? item?.name ?? item?.category;
          const body = item?.description ?? item?.body ?? item?.text ?? item?.summary ?? item?.detail;
          if (title || body) {
            const dotColor = statusStyle(item?.severity ?? item?.risk ?? item?.priority).color;
            return (
              <div key={i} className="d-insight-item">
                <span className="d-insight-dot" style={{ background: dotColor }} />
                <div>
                  {title && <div className="d-insight-title">{title}</div>}
                  {body && <p className="d-insight-body">{body}</p>}
                </div>
              </div>
            );
          }
          return (
            <div key={i} className="d-insight-item" style={{ display: "block" }}>
              <KeyValueGrid data={item} />
            </div>
          );
        })}
      </div>
    );
  }
  if (items && typeof items === "object" && Object.keys(items).length) {
    return <KeyValueGrid data={items} />;
  }
  return <div className="d-empty">No insights returned yet.</div>;
}

function SimulationView({ raw }: { raw: any }) {
  const data = unwrap(raw, ["data", "result", "results"]);
  if (!data) return <div className="d-empty">No simulation data.</div>;

  const trajectory = data.trajectory ?? data.projection ?? data.points ?? data.timeline ?? data.series;
  const current = data.currentValue ?? data.current ?? data.baseline;
  const projected = data.projectedValue ?? data.projected ?? data.target ?? data.finalValue;
  const risk = data.riskLevel ?? data.risk ?? data.band;
  const note = data.interpretation ?? data.summary ?? data.recommendation ?? data.note;

  const chartPoints = Array.isArray(trajectory)
    ? trajectory.map((p: any, i: number) => ({
        t: p.date ?? p.day ?? p.label ?? p.t ?? String(i),
        v: Number(p.value ?? p.v ?? p.projected ?? 0),
      }))
    : [];

  const hasHeadline = current != null || projected != null;

  if (!hasHeadline && !chartPoints.length && !note) {
    return <KeyValueGrid data={data} />;
  }

  return (
    <div>
      {hasHeadline && (
        <div className="d-sim-headline">
          {current != null && (
            <div className="d-sim-stat">
              <span className="d-label">Current</span>
              <span className="d-sim-num">{formatValue(current)}</span>
            </div>
          )}
          {current != null && projected != null && <span className="d-sim-arrow">→</span>}
          {projected != null && (
            <div className="d-sim-stat">
              <span className="d-label">Projected</span>
              <span className="d-sim-num" style={{ color: "var(--teal)" }}>{formatValue(projected)}</span>
            </div>
          )}
          {risk && <StatusPill value={String(risk)} />}
        </div>
      )}
      {chartPoints.length > 0 && (
        <div className="chart-wrap" style={{ height: 160, marginTop: 14 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartPoints}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="t" tick={{ fill: "var(--muted)", fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "var(--muted)" }}
                itemStyle={{ color: "var(--teal)" }}
              />
              <Line type="monotone" dataKey="v" stroke="var(--teal)" strokeWidth={2} dot={{ r: 3, fill: "var(--teal)" }} activeDot={{ r: 5, fill: "var(--teal)" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {note && <p className="d-hint" style={{ marginTop: 12 }}>{note}</p>}
    </div>
  );
}

// Profile fields, reused for both first-time onboarding and the "edit
// profile" panel — never duplicated between the two states.
function ProfileFields({
  displayName, setDisplayName, age, setAge, sex, setSex,
  heightCm, setHeightCm, weightKg, setWeightKg, ancestry, setAncestry, bmi,
}: {
  displayName: string; setDisplayName: (v: string) => void;
  age: number; setAge: (v: number) => void;
  sex: "male" | "female" | "intersex"; setSex: (v: "male" | "female" | "intersex") => void;
  heightCm: number; setHeightCm: (v: number) => void;
  weightKg: number; setWeightKg: (v: number) => void;
  ancestry: string; setAncestry: (v: string) => void;
  bmi: number;
}) {
  return (
    <>
      <DField label="Display name">
        <input className="d-input" value={displayName} onChange={e => setDisplayName(e.target.value)} />
      </DField>
      <div className="d-row">
        <DField label="Age">
          <input className="d-input" type="number" value={age} onChange={e => setAge(+e.target.value)} />
        </DField>
        <DField label="Sex">
          <select className="d-input" value={sex} onChange={e => setSex(e.target.value as any)}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="intersex">Intersex</option>
          </select>
        </DField>
      </div>
      <div className="d-row">
        <DField label="Height (cm)">
          <input className="d-input" type="number" value={heightCm} onChange={e => setHeightCm(+e.target.value)} />
        </DField>
        <DField label="Weight (kg)">
          <input className="d-input" type="number" value={weightKg} onChange={e => setWeightKg(+e.target.value)} />
        </DField>
      </div>
      <DField label="Ancestry">
        <input className="d-input" value={ancestry} onChange={e => setAncestry(e.target.value)} />
      </DField>
      <div className="d-bmi-row">
        BMI: <strong>{Number.isFinite(bmi) ? bmi.toFixed(1) : "—"}</strong>
      </div>
    </>
  );
}

// ─── page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {

  // ── API health check ───────────────────────────────────────────────────────
  const [apiOk,  setApiOk]  = useState<boolean | null>(null);
  const [apiMsg, setApiMsg] = useState<string>("");

  useEffect(() => {
    fetch("/api/health")
      .then(r => r.json())
      .then(d => {
        setApiOk(d.ok);
        setApiMsg(d.ok
          ? `Connected · ${d.baseUrl} · key ${d.keyPrefix}`
          : d.error ?? d.hint ?? "API key check failed");
      })
      .catch(() => { setApiOk(false); setApiMsg("Could not reach /api/health"); });
  }, []);

  // ── twin creation ──────────────────────────────────────────────────────────
  const [displayName, setDisplayName] = useState("");
  const [age,         setAge]         = useState(0);
  const [sex,         setSex]         = useState<"male" | "female" | "intersex">("female");
  const [heightCm,    setHeightCm]    = useState(0);
  const [weightKg,    setWeightKg]    = useState(0);
  const [ancestry,    setAncestry]    = useState("");
  const [twinId,      setTwinId]      = useState<string | null>(null);
  const [twinBusy,    setTwinBusy]    = useState(false);
  const [twinErr,     setTwinErr]     = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);

  const bmi = heightCm > 0 ? +(weightKg / ((heightCm / 100) ** 2)).toFixed(1) : NaN;

  const createTwin = useCallback(async () => {
    setTwinBusy(true); setTwinErr(null);
    try {
      const r = await api<{ data: { id: string } }>("/api/twin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          personalisationProfile: { age, sex, heightCm, weightKg, bmi, skinTone: "IV", ancestry },
        }),
      });
      setTwinId(r.data.id);
      setEditingProfile(false);
    } catch (e) { setTwinErr(String(e)); }
    finally     { setTwinBusy(false); }
  }, [displayName, age, sex, heightCm, weightKg, ancestry, bmi]);

  // ── vital logging ──────────────────────────────────────────────────────────
  const [loincCode,   setLoincCode]   = useState(LOINC_OPTIONS[0].code);
  const [vitalValue,  setVitalValue]  = useState("");
  const [vitalBusy,   setVitalBusy]   = useState(false);
  const [vitalLog,    setVitalLog]    = useState<{ label: string; value: string; ts: string }[]>([]);
  const [vitalErr,    setVitalErr]    = useState<string | null>(null);
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);

  const logVital = useCallback(async () => {
    if (!twinId || !vitalValue) return;
    setVitalBusy(true); setVitalErr(null);
    try {
      const selected = LOINC_OPTIONS.find(o => o.code === loincCode)!;
      await api("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          twinId,
          eventType: "vital_reading",
          occurredAt: new Date().toISOString(),
          title: selected.label,
          data: { code: loincCode, value: Number(vitalValue), unit: "" },
          source: { plugin: "twinsense-demo" },
        }),
      });
      setVitalLog(prev => [
        { label: selected.label, value: vitalValue, ts: new Date().toLocaleTimeString() },
        ...prev.slice(0, 9),
      ]);
      setVitalValue("");
      setLastEventAt(new Date().toLocaleTimeString());
    } catch (e) { setVitalErr(String(e)); }
    finally     { setVitalBusy(false); }
  }, [twinId, loincCode, vitalValue]);

  // ── biomarker trends ───────────────────────────────────────────────────────
  const [trendCode,   setTrendCode]   = useState(LOINC_OPTIONS[0].code);
  const [trendData,   setTrendData]   = useState<{ t: string; v: number }[]>([]);
  const [trendBusy,   setTrendBusy]   = useState(false);
  const [trendErr,    setTrendErr]    = useState<string | null>(null);

  const loadTrends = useCallback(async () => {
    if (!twinId) return;
    setTrendBusy(true); setTrendErr(null);
    try {
      const raw = await api<any>(`/api/biomarker-trends?twinId=${twinId}&loincCodes=${trendCode}&windowDays=90`);
      const points: { t: string; v: number }[] = [];
      const arr = raw?.data ?? raw?.results ?? raw?.trends ?? raw ?? [];
      if (Array.isArray(arr)) {
        arr.forEach((p: any) => {
          const t = p.date ?? p.recordedAt ?? p.occurredAt ?? p.ts ?? "";
          const v = p.value ?? p.val ?? 0;
          if (t) points.push({ t: t.slice(0, 10), v: Number(v) });
        });
      }
      setTrendData(points.length ? points : []);
    } catch (e) { setTrendErr(String(e)); }
    finally     { setTrendBusy(false); }
  }, [twinId, trendCode]);

  // ── NEWS2 ──────────────────────────────────────────────────────────────────
  const [rr,   setRr]   = useState(18);
  const [spo2, setSpo2] = useState(96);
  const [o2,   setO2]   = useState(false);
  const [temp, setTemp] = useState(37.1);
  const [sbp,  setSbp]  = useState(118);
  const [hr,   setHr]   = useState(82);
  const [avpu, setAvpu] = useState<"alert"|"voice"|"pain"|"unresponsive">("alert");
  const [news2,     setNews2]     = useState<any>(null);
  const [news2Busy, setNews2Busy] = useState(false);
  const [news2Err,  setNews2Err]  = useState<string | null>(null);

  const calcNews2 = useCallback(async () => {
    setNews2Busy(true); setNews2Err(null);
    try {
      // Step 2 — CDSS pure function
      const r = await api<{ data: any }>("/api/news2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ respiratoryRate: rr, oxygenSaturation: spo2,
          supplementalOxygen: o2, temperature: temp, systolicBP: sbp,
          heartRate: hr, consciousness: avpu }),
      });
      const result = r.data;
      setNews2(result);
      setLastEventAt(new Date().toLocaleTimeString());

      // Step 3 — Write NEWS2 score back onto the twin as an event
      if (twinId && result?.total != null) {
        try {
          await api("/api/events", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              twinId,
              eventType: "cdss_score",
              occurredAt: new Date().toISOString(),
              title: "NEWS2 Score",
              data: { code: "NEWS2_TOTAL", value: result.total, risk: result.risk },
              source: { plugin: "twinsense-cdss" },
            }),
          });
        } catch (_) { /* writeback failure is non-blocking */ }

        // Step 4 — Evaluate alert rule: NEWS2 >= 5 triggers escalation
        try {
          await api("/api/alert-rules", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              twinId,
              ruleType: "absolute_threshold",
              metricCode: "NEWS2_TOTAL",
              operator: "gte",
              thresholdValue: 5,
              description: "Urgent senior review — NEWS2 >= 5",
            }),
          });
        } catch (_) { /* alert rule failure is non-blocking */ }
      }
    } catch (e) { setNews2Err(String(e)); }
    finally     { setNews2Busy(false); }
  }, [twinId, rr, spo2, o2, temp, sbp, hr, avpu]);

  // ── readiness ──────────────────────────────────────────────────────────────
  const [readiness,     setReadiness]     = useState<any>(null);
  const [readinessBusy, setReadinessBusy] = useState(false);
  const [readinessErr,  setReadinessErr]  = useState<string | null>(null);

  const loadReadiness = useCallback(async () => {
    if (!twinId) return;
    setReadinessBusy(true); setReadinessErr(null);
    try {
      const r = await api<{ data: any }>(`/api/readiness?patientId=${twinId}`);
      setReadiness(r.data);
    } catch (e) { setReadinessErr(String(e)); }
    finally     { setReadinessBusy(false); }
  }, [twinId]);

  // ── insights ───────────────────────────────────────────────────────────────
  const [insights,     setInsights]     = useState<any>(null);
  const [insightsBusy, setInsightsBusy] = useState(false);
  const [insightsErr,  setInsightsErr]  = useState<string | null>(null);

  const loadInsights = useCallback(async () => {
    setInsightsBusy(true); setInsightsErr(null);
    try {
      const r = await api<any>("/api/insights");
      setInsights(r);
    } catch (e) { setInsightsErr(String(e)); }
    finally     { setInsightsBusy(false); }
  }, []);

  // ── simulation ─────────────────────────────────────────────────────────────
  const [simType,    setSimType]    = useState(SIM_TYPES[0]);
  const [simResult,  setSimResult]  = useState<any>(null);
  const [simBusy,    setSimBusy]    = useState(false);
  const [simErr,     setSimErr]     = useState<string | null>(null);

  const runSim = useCallback(async () => {
    if (!twinId) return;
    setSimBusy(true); setSimErr(null); setSimResult(null);
    try {
      const r = await api<any>("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ twinId, simulationType: simType, parameters: {} }),
      });
      setSimResult(r);
    } catch (e) { setSimErr(String(e)); }
    finally     { setSimBusy(false); }
  }, [twinId, simType]);

  // ── render ─────────────────────────────────────────────────────────────────

  const news2Style = statusStyle(news2?.risk);

  return (
    <div className="d-shell">

      {/* ── API status banner ──────────────────────────────────────────────── */}
      {apiOk !== null && (
        <div style={{
          padding: "7px 28px",
          fontSize: 12,
          fontWeight: 500,
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: apiOk ? "var(--teal-dim)" : "var(--bad-dim)",
          color: apiOk ? "var(--teal)" : "var(--bad)",
          borderBottom: `1px solid ${apiOk ? "rgba(23,184,151,.25)" : "rgba(220,38,38,.2)"}`,
        }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: "currentColor", flexShrink: 0, display: "inline-block" }} />
          {apiOk ? `Demo mode — all data is local, no real API calls` : `API error: ${apiMsg}`}
          {!apiOk && (
            <a href="/api/health" target="_blank" rel="noreferrer"
              style={{ marginLeft: "auto", textDecoration: "underline", color: "inherit", fontWeight: 600 }}>
              Full diagnostic
            </a>
          )}
        </div>
      )}
      {apiOk === null && (
        <div style={{ padding: "7px 28px", fontSize: 12, color: "var(--muted)", background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
          Checking API connection...
        </div>
      )}

      {/* ── app header ─────────────────────────────────────────────────────── */}
      <header className="d-header">
        <div className="d-header-left">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" style={{ color: "var(--teal)" }}>
            <path d="M4 10h2l2-4 3 8 2-5 1 2h2" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="d-header-title">Ontomorph Twin Engine</span>
        </div>
        <div className="d-header-center">
          {!twinId && <span className="d-header-muted">No twin created yet</span>}
          {twinId && lastEventAt && <span className="d-header-muted">Last update: {lastEventAt}</span>}
        </div>
        <div className="d-header-right">
          <span className="d-dot" style={{ background: twinId ? "var(--teal)" : "var(--amber)" }} />
          <span className="d-header-muted">{twinId ? "ACTIVE" : "IDLE"}</span>
        </div>
      </header>

      {/* ── onboarding: no twin yet ────────────────────────────────────────── */}
      {!twinId && (
        <div className="container fade-in">
          <h1>Create a digital twin</h1>
          <p className="muted" style={{ marginBottom: 24 }}>
            Register a patient to start capturing vitals, scoring NEWS2, and running what-if simulations.
          </p>
          <div className="card">
            <ProfileFields
              displayName={displayName} setDisplayName={setDisplayName}
              age={age} setAge={setAge}
              sex={sex} setSex={setSex}
              heightCm={heightCm} setHeightCm={setHeightCm}
              weightKg={weightKg} setWeightKg={setWeightKg}
              ancestry={ancestry} setAncestry={setAncestry}
              bmi={bmi}
            />
            <button className="btn btn-teal btn-full" onClick={createTwin} disabled={twinBusy}>
              {twinBusy ? "Creating..." : "Create twin"}
            </button>
            {twinErr && <p className="error" style={{ marginTop: 10 }}>{twinErr}</p>}
          </div>
        </div>
      )}

      {/* ── patient summary band + workspace ───────────────────────────────── */}
      {twinId && (
        <>
          <div className="d-patient-band">
            <div className="d-patient-id">
              <div className="d-patient-avatar">{initials(displayName || "Patient")}</div>
              <div>
                <div className="d-patient-name">{displayName || "Unnamed patient"}</div>
                <div className="d-patient-meta">
                  {age || "—"} yrs · {sex} · BMI {Number.isFinite(bmi) ? bmi.toFixed(1) : "—"}
                </div>
              </div>
            </div>
            <div className="d-patient-stats">
              <div className="d-patient-stat">
                <span className="d-label">NEWS2</span>
                <span className="d-patient-stat-val" style={{ color: news2 ? news2Style.color : "var(--dimmed)" }}>
                  {news2 ? news2.total : "—"}
                </span>
              </div>
              <div className="d-patient-stat">
                <span className="d-label">Readiness</span>
                <span className="d-patient-stat-val" style={{ color: readiness ? statusStyle(readiness.band).color : "var(--dimmed)" }}>
                  {readiness?.score ?? "—"}
                </span>
              </div>
            </div>
            <button className="d-btn d-btn-ghost" onClick={() => setEditingProfile(v => !v)}>
              {editingProfile ? "Close" : "Edit profile"}
            </button>
          </div>

          {editingProfile && (
            <div style={{ padding: "18px 28px 0" }}>
              <div className="d-card" style={{ maxWidth: 480 }}>
                <div className="d-card-title">Edit profile</div>
                <ProfileFields
                  displayName={displayName} setDisplayName={setDisplayName}
                  age={age} setAge={setAge}
                  sex={sex} setSex={setSex}
                  heightCm={heightCm} setHeightCm={setHeightCm}
                  weightKg={weightKg} setWeightKg={setWeightKg}
                  ancestry={ancestry} setAncestry={setAncestry}
                  bmi={bmi}
                />
                <button className="d-btn d-btn-primary" onClick={createTwin} disabled={twinBusy}>
                  {twinBusy ? "Saving..." : "Save as new twin record"}
                </button>
                <p className="d-hint">Saving registers a new twin record with these details.</p>
                {twinErr && <p className="d-err">{twinErr}</p>}
              </div>
            </div>
          )}

          <div className="d-grid">

            {/* ═══════════════════════════ COLUMN 1 ══════════════════════════ */}
            <div className="d-col">

              {/* Log Vitals */}
              <DCard title="Log Vitals / Labs">
                <DField label="LOINC code">
                  <select className="d-input" value={loincCode} onChange={e => setLoincCode(e.target.value)}>
                    {LOINC_OPTIONS.map(o => (
                      <option key={o.code} value={o.code}>{o.code} · {o.label}</option>
                    ))}
                  </select>
                </DField>
                <DField label="Value">
                  <input className="d-input" type="number" placeholder="e.g. 115"
                    value={vitalValue} onChange={e => setVitalValue(e.target.value)} />
                </DField>
                <button className="d-btn d-btn-primary" onClick={logVital}
                  disabled={vitalBusy || !vitalValue}>
                  {vitalBusy ? "Logging..." : "Submit event"}
                </button>
                {vitalErr && <p className="d-err">{vitalErr}</p>}
                {vitalLog.length > 0 ? (
                  <div className="d-log">
                    {vitalLog.map((l, i) => (
                      <div key={i} className="d-log-row">
                        <span className="d-log-ts">{l.ts}</span>
                        <span>{l.label}</span>
                        <span className="d-log-val">{l.value}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="d-empty">No readings logged yet.</div>
                )}
              </DCard>

              {/* Biomarker Trends */}
              <DCard title="Biomarker Trends">
                <div className="d-row" style={{ marginBottom: 12 }}>
                  <select className="d-input" style={{ flex: 1 }}
                    value={trendCode} onChange={e => setTrendCode(e.target.value)}>
                    {LOINC_OPTIONS.map(o => (
                      <option key={o.code} value={o.code}>{o.code} · {o.label}</option>
                    ))}
                  </select>
                  <button className="d-btn d-btn-ghost" onClick={loadTrends}
                    disabled={trendBusy} style={{ flexShrink: 0 }}>
                    {trendBusy ? "…" : "Load"}
                  </button>
                </div>
                {trendErr && <p className="d-err">{trendErr}</p>}
                {trendBusy ? (
                  <Skeleton lines={4} height={20} />
                ) : trendData.length > 0 ? (
                  <div style={{ height: 180 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="t" tick={{ fill: "var(--muted)", fontSize: 10 }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fill: "var(--muted)", fontSize: 10 }} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                          labelStyle={{ color: "var(--muted)" }}
                          itemStyle={{ color: "var(--teal)" }}
                        />
                        <Line type="monotone" dataKey="v" stroke="var(--teal)" strokeWidth={2} dot={{ r: 3, fill: "var(--teal)" }} activeDot={{ r: 5, fill: "var(--teal)" }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="d-empty">No trend data yet. Log vitals then load.</div>
                )}
              </DCard>

            </div>

            {/* ═══════════════════════════ COLUMN 2 ══════════════════════════ */}
            <div className="d-col">

              {/* NEWS2 */}
              <DCard title="NEWS2 Deterioration Score">
                <div className="d-news2-grid">
                  <DField label="Resp rate (br/min)">
                    <input className="d-input" type="number" value={rr} onChange={e => setRr(+e.target.value)} />
                  </DField>
                  <DField label="SpO₂ (%)">
                    <input className="d-input" type="number" value={spo2} onChange={e => setSpo2(+e.target.value)} />
                  </DField>
                  <DField label="Temperature (°C)">
                    <input className="d-input" type="number" step="0.1" value={temp} onChange={e => setTemp(+e.target.value)} />
                  </DField>
                  <DField label="Systolic BP (mmHg)">
                    <input className="d-input" type="number" value={sbp} onChange={e => setSbp(+e.target.value)} />
                  </DField>
                  <DField label="Heart rate (bpm)">
                    <input className="d-input" type="number" value={hr} onChange={e => setHr(+e.target.value)} />
                  </DField>
                  <DField label="Supp. O₂">
                    <select className="d-input" value={String(o2)} onChange={e => setO2(e.target.value === "true")}>
                      <option value="false">No</option>
                      <option value="true">Yes</option>
                    </select>
                  </DField>
                  <DField label="Consciousness (AVPU)">
                    <select className="d-input" value={avpu} onChange={e => setAvpu(e.target.value as any)}>
                      <option value="alert">Alert</option>
                      <option value="voice">Voice</option>
                      <option value="pain">Pain</option>
                      <option value="unresponsive">Unresponsive</option>
                    </select>
                  </DField>
                </div>
                <button className="d-btn d-btn-primary" onClick={calcNews2} disabled={news2Busy}>
                  {news2Busy ? "Scoring..." : "Calculate NEWS2"}
                </button>
                {news2Err && <p className="d-err">{news2Err}</p>}
                {news2Busy && !news2 && <div style={{ marginTop: 14 }}><Skeleton lines={2} height={18} /></div>}
                {news2 && (
                  <div className="d-news2-result" style={{ borderColor: news2Style.color }}>
                    <div className="d-news2-score" style={{ color: news2Style.color }}>{news2.total}</div>
                    <div>
                      <StatusPill value={news2.risk} />
                      <p className="d-hint" style={{ marginTop: 6 }}>{news2.escalation}</p>
                      <p className="d-hint">Monitor: {news2.monitoringFrequency}</p>
                    </div>
                  </div>
                )}
              </DCard>

              {/* Readiness */}
              <DCard title="Readiness & Recovery">
                <button className="d-btn d-btn-ghost" onClick={loadReadiness}
                  disabled={readinessBusy} style={{ marginBottom: 12 }}>
                  {readinessBusy ? "Loading..." : "Load readiness"}
                </button>
                {readinessErr && <p className="d-err">{readinessErr}</p>}
                {readinessBusy ? (
                  <Skeleton lines={3} height={16} />
                ) : readiness ? (
                  <div>
                    <div className="d-readiness-score">
                      <span style={{ fontSize: 40, fontWeight: 800, color: statusStyle(readiness.band).color }}>
                        {readiness.score ?? "N/A"}
                      </span>
                      {readiness.band && <StatusPill value={readiness.band} />}
                    </div>
                    <p className="d-hint" style={{ marginTop: 8 }}>{readiness.interpretation}</p>
                    {readiness.components && <KeyValueGrid data={readiness.components} />}
                  </div>
                ) : (
                  <div className="d-empty">No data yet.</div>
                )}
              </DCard>

            </div>

            {/* ═══════════════════════════ COLUMN 3 ══════════════════════════ */}
            <div className="d-col">

              {/* AI Insights */}
              <DCard title="AI Clinical Insights">
                <button className="d-btn d-btn-ghost" onClick={loadInsights}
                  disabled={insightsBusy} style={{ marginBottom: 12 }}>
                  {insightsBusy ? "Loading..." : "Load insights"}
                </button>
                {insightsErr && <p className="d-err">{insightsErr}</p>}
                {insightsBusy ? (
                  <Skeleton lines={4} height={16} />
                ) : insights ? (
                  <InsightsView raw={insights} />
                ) : (
                  <div className="d-empty">No insights loaded.</div>
                )}
              </DCard>

              {/* Simulation */}
              <DCard title="What-If Simulation">
                <DField label="Simulation type">
                  <select className="d-input" value={simType} onChange={e => setSimType(e.target.value)}>
                    {SIM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </DField>
                <button className="d-btn d-btn-primary" onClick={runSim} disabled={simBusy}>
                  {simBusy ? "Running..." : "Run simulation"}
                </button>
                {simErr && <p className="d-err">{simErr}</p>}
                {simBusy && <div style={{ marginTop: 14 }}><Skeleton lines={3} height={18} /></div>}
                {simResult && !simBusy && (
                  <div style={{ marginTop: 14 }}>
                    <SimulationView raw={simResult} />
                  </div>
                )}
              </DCard>

            </div>
          </div>
        </>
      )}
    </div>
  );
}