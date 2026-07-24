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

const RISK_COLOR: Record<string, string> = {
  low: "#17b897",
  "low-medium": "#d4960a",
  medium: "#d4960a",
  high: "#dc2626",
};

const LOINC_OPTIONS = [
  { code: "8867-4",  label: "Heart rate (bpm)" },
  { code: "9279-1",  label: "Respiratory rate (br/min)" },
  { code: "59408-5", label: "SpO₂ (%)" },
  { code: "8310-5",  label: "Body temperature (°C)" },
  { code: "8480-6",  label: "Systolic BP (mmHg)" },
  { code: "29463-7", label: "Body weight (kg)" },
];

const SIM_TYPES = ["weight_bmi", "bp_trajectory", "cv_risk", "ldl_trajectory", "hba1c_trajectory"];

// ─── sub-components ───────────────────────────────────────────────────────────

function DCard({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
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

function StatusPill({ value, map }: { value: string; map: Record<string, string> }) {
  const color = map[value] ?? "#94A3B8";
  return (
    <span className="d-pill" style={{ color, borderColor: color + "44", background: color + "18" }}>
      {value.toUpperCase()}
    </span>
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

  const createTwin = useCallback(async () => {
    setTwinBusy(true); setTwinErr(null);
    try {
      const bmi = +(weightKg / ((heightCm / 100) ** 2)).toFixed(1);
      const r = await api<{ data: { id: string } }>("/api/twin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          personalisationProfile: { age, sex, heightCm, weightKg, bmi, skinTone: "IV", ancestry },
        }),
      });
      setTwinId(r.data.id);
    } catch (e) { setTwinErr(String(e)); }
    finally     { setTwinBusy(false); }
  }, [displayName, age, sex, heightCm, weightKg, ancestry]);

  // ── vital logging ──────────────────────────────────────────────────────────
  const [loincCode,   setLoincCode]   = useState(LOINC_OPTIONS[0].code);
  const [vitalValue,  setVitalValue]  = useState("");
  const [vitalBusy,   setVitalBusy]   = useState(false);
  const [vitalLog,    setVitalLog]    = useState<{ label: string; value: string; ts: string }[]>([]);
  const [vitalErr,    setVitalErr]    = useState<string | null>(null);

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
      // Response shape isn't guaranteed — try common shapes defensively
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

  const news2Color = news2 ? (RISK_COLOR[news2.risk] ?? "var(--muted)") : "var(--muted)";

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
          {apiOk ? `API connected — ${apiMsg}` : `API error: ${apiMsg}`}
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

      {/* ── header ─────────────────────────────────────────────────────────── */}
      <header className="d-header">
        <div className="d-header-left">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" style={{ color: "var(--teal)" }}>
            <path d="M4 10h2l2-4 3 8 2-5 1 2h2" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="d-header-title">Ontomorph Twin Engine</span>
        </div>
        <div className="d-header-center">
          {twinId
            ? <><span className="d-header-muted">Twin ID:</span> <code className="d-code">{twinId.slice(0, 18)}...</code></>
            : <span className="d-header-muted">No twin created yet</span>}
        </div>
        <div className="d-header-right">
          <span className="d-dot" style={{ background: twinId ? "var(--teal)" : "var(--amber)" }} />
          <span className="d-header-muted">{twinId ? "ACTIVE" : "IDLE"}</span>
        </div>
      </header>

      {/* ── 3-column grid ──────────────────────────────────────────────────── */}
      <div className="d-grid">

        {/* ═══════════════════════════ COLUMN 1 ══════════════════════════════ */}
        <div className="d-col">

          {/* Patient Profile */}
          <DCard title="Patient Profile" icon="">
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
              BMI: <strong>{(weightKg / ((heightCm / 100) ** 2)).toFixed(1)}</strong>
            </div>
            <button className="d-btn d-btn-primary" onClick={createTwin} disabled={twinBusy}>
              {twinBusy ? "Creating..." : twinId ? "Twin created — create new" : "Create twin"}
            </button>
            {twinErr && <p className="d-err">{twinErr}</p>}
          </DCard>

          {/* Log Vitals */}
          <DCard title="Log Vitals / Labs" icon="">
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
              disabled={!twinId || vitalBusy || !vitalValue}>
              {vitalBusy ? "Logging..." : "Submit event"}
            </button>
            {!twinId && <p className="d-hint">Create a twin first.</p>}
            {vitalErr && <p className="d-err">{vitalErr}</p>}
            {vitalLog.length > 0 && (
              <div className="d-log">
                {vitalLog.map((l, i) => (
                  <div key={i} className="d-log-row">
                    <span className="d-log-ts">{l.ts}</span>
                    <span>{l.label}</span>
                    <span className="d-log-val">{l.value}</span>
                  </div>
                ))}
              </div>
            )}
          </DCard>

        </div>

        {/* ═══════════════════════════ COLUMN 2 ══════════════════════════════ */}
        <div className="d-col">

          {/* Biomarker Trends */}
          <DCard title="Biomarker Trends" icon="">
            <div className="d-row" style={{ marginBottom: 12 }}>
              <select className="d-input" style={{ flex: 1 }}
                value={trendCode} onChange={e => setTrendCode(e.target.value)}>
                {LOINC_OPTIONS.map(o => (
                  <option key={o.code} value={o.code}>{o.code} · {o.label}</option>
                ))}
              </select>
              <button className="d-btn d-btn-ghost" onClick={loadTrends}
                disabled={!twinId || trendBusy} style={{ flexShrink: 0 }}>
                {trendBusy ? "…" : "Load"}
              </button>
            </div>
            {trendErr && <p className="d-err">{trendErr}</p>}
            {trendData.length > 0 ? (
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e0" />
                    <XAxis dataKey="t" tick={{ fill: "#888880", fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fill: "#888880", fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ background: "#ffffff", border: "1px solid #e5e5e0", borderRadius: 8, fontSize: 12 }}
                      labelStyle={{ color: "#888880" }}
                      itemStyle={{ color: "#17b897" }}
                    />
                    <Line type="monotone" dataKey="v" stroke="#17b897" strokeWidth={2} dot={{ r: 3, fill: "#17b897" }} activeDot={{ r: 5, fill: "#17b897" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="d-empty">
                {trendBusy ? "Loading..." : "No trend data yet. Log vitals then load."}
              </div>
            )}
          </DCard>

          {/* NEWS2 */}
          <DCard title="NEWS2 Deterioration Score" icon="">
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
            {news2 && (
              <div className="d-news2-result" style={{ borderColor: news2Color + "44" }}>
                <div className="d-news2-score" style={{ color: news2Color }}>{news2.total}</div>
                <div>
                  <StatusPill value={news2.risk} map={RISK_COLOR} />
                  <p className="d-hint" style={{ marginTop: 6 }}>{news2.escalation}</p>
                  <p className="d-hint">Monitor: {news2.monitoringFrequency}</p>
                </div>
              </div>
            )}
          </DCard>

        </div>

        {/* ═══════════════════════════ COLUMN 3 ══════════════════════════════ */}
        <div className="d-col">

          {/* Readiness */}
          <DCard title="Readiness & Recovery" icon="">
            <button className="d-btn d-btn-ghost" onClick={loadReadiness}
              disabled={!twinId || readinessBusy} style={{ marginBottom: 12 }}>
              {readinessBusy ? "Loading..." : "Load readiness"}
            </button>
            {!twinId && <p className="d-hint">Create a twin first.</p>}
            {readinessErr && <p className="d-err">{readinessErr}</p>}
            {readiness ? (
              <div>
                <div className="d-readiness-score">
                  <span style={{ fontSize: 40, fontWeight: 800, color: readiness.band === "good" ? "#17b897" : readiness.band === "moderate" ? "#d4960a" : "#dc2626" }}>
                    {readiness.score ?? "N/A"}
                  </span>
                  {readiness.band && <StatusPill value={readiness.band} map={{ good: "#17b897", moderate: "#d4960a", low: "#dc2626" }} />}
                </div>
                <p className="d-hint" style={{ marginTop: 8 }}>{readiness.interpretation}</p>
                {readiness.components && (
                  <div className="d-components">
                    {Object.entries(readiness.components).map(([k, v]) => (
                      <div key={k} className="d-component-row">
                        <span className="d-header-muted" style={{ textTransform: "capitalize" }}>{k}</span>
                        <span style={{ fontWeight: 600 }}>{v != null ? String(v) : "N/A"}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="d-empty">{readinessBusy ? "Loading..." : "No data yet."}</div>
            )}
          </DCard>

          {/* AI Insights */}
          <DCard title="AI Clinical Insights" icon="">
            <button className="d-btn d-btn-ghost" onClick={loadInsights}
              disabled={insightsBusy} style={{ marginBottom: 12 }}>
              {insightsBusy ? "Loading..." : "Load insights"}
            </button>
            {insightsErr && <p className="d-err">{insightsErr}</p>}
            {insights ? (
              <pre className="d-pre">{JSON.stringify(insights, null, 2)}</pre>
            ) : (
              <div className="d-empty">{insightsBusy ? "Loading..." : "No insights loaded."}</div>
            )}
          </DCard>

          {/* Simulation */}
          <DCard title="What-If Simulation" icon="">
            <DField label="Simulation type">
              <select className="d-input" value={simType} onChange={e => setSimType(e.target.value)}>
                {SIM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </DField>
            <button className="d-btn d-btn-primary" onClick={runSim}
              disabled={!twinId || simBusy}>
              {simBusy ? "Running..." : "Run simulation"}
            </button>
            {!twinId && <p className="d-hint">Create a twin first.</p>}
            {simErr && <p className="d-err">{simErr}</p>}
            {simResult && (
              <pre className="d-pre" style={{ marginTop: 12 }}>{JSON.stringify(simResult, null, 2)}</pre>
            )}
          </DCard>

        </div>
      </div>
    </div>
  );
}
