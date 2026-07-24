import Link from "next/link";

const stages = [
  {
    num: "01",
    title: "Telemetry Stream Ingestion",
    endpoint: "POST /twins/{id}/events/",
    auth: "Owner Auth",
    authColor: "var(--amber)",
    authBg: "var(--amber-bg)",
    authBorder: "rgba(212,150,10,.3)",
    desc: "Raw biometric readings (Heart Rate, Respiratory Rate, Blood Pressure, SpO₂, Temperature, AVPU Consciousness, Supplemental O₂) are written into the twin's event timeline as discrete LOINC-coded events.",
    clinical: "Vital signs rarely deteriorate simultaneously. Storing readings as discrete timeline events preserves historical trends without overwriting baseline context.",
  },
  {
    num: "02",
    title: "Stateless CDSS Evaluation",
    endpoint: "POST /v1/cdss/calculate-news2",
    auth: "CDSS — pure function",
    authColor: "#3b82d4",
    authBg: "#f0f6ff",
    authBorder: "#bfdbfe",
    desc: "The application pulls the latest state snapshot and passes all 7 parameters into the stateless NEWS2 Clinical Decision Support engine. Returns { total, risk, components, escalation, monitoringFrequency }.",
    clinical: "Removes human cognitive bias. Instead of evaluating a single parameter spike (e.g. HR at 110 bpm), the engine scores multi-system drift as a unified aggregate risk.",
  },
  {
    num: "03",
    title: "Score Writeback & Audit Trail",
    endpoint: "POST /twins/{id}/events/",
    auth: "Owner Auth",
    authColor: "var(--amber)",
    authBg: "var(--amber-bg)",
    authBorder: "rgba(212,150,10,.3)",
    desc: "The calculated NEWS2 score (0–20) and risk tier are written back to the twin as an independent metric event (NEWS2_TOTAL). The score now has a history, not just a one-off API response.",
    clinical: "Creates an immutable, time-stamped clinical record of deteriorating patient status — available for handover documentation and audit logging.",
  },
  {
    num: "04",
    title: "Automated Server-Side Escalation",
    endpoint: "POST /twins/{id}/alert-rules/evaluate",
    auth: "Owner Auth",
    authColor: "var(--amber)",
    authBg: "var(--amber-bg)",
    authBorder: "rgba(212,150,10,.3)",
    desc: "A platform-level threshold rule (operator: gte, thresholdValue: 5) is evaluated directly by the twin core engine — not a frontend if-statement. Fires immediately when NEWS2 ≥ 5 or any single parameter scores 3.",
    clinical: "Escalation is handled by the core platform architecture, ensuring immediate, reliable alerts during critical patient decay — independent of any UI state.",
  },
];

const news2Params = [
  { vital: "Respiration Rate",     loinc: "9279-1",  trigger: "≤ 8 or ≥ 25 br/min",   target: "12–20 br/min" },
  { vital: "SpO₂ Scale 1",         loinc: "59408-5", trigger: "≤ 91%",                target: "≥ 96%" },
  { vital: "Systolic BP",          loinc: "8480-6",  trigger: "≤ 90 mmHg",            target: "111–219 mmHg" },
  { vital: "Heart Rate",           loinc: "8867-4",  trigger: "≤ 40 or ≥ 131 bpm",    target: "51–90 bpm" },
  { vital: "Consciousness (AVPU)", loinc: "67775-7", trigger: "Any response ≠ Alert", target: "Alert (A)" },
  { vital: "Temperature",          loinc: "8310-5",  trigger: "≤ 35.0°C",             target: "36.1–38.0°C" },
  { vital: "Supplemental O₂",      loinc: "3150-0",  trigger: "Supplemental oxygen",  target: "Room Air" },
];

const pipeline = [
  { step: "1", method: "POST", path: "/twins/{id}/events/",              note: "Ingest telemetry",              auth: "Owner Auth" },
  { step: "2", method: "POST", path: "/v1/cdss/calculate-news2",         note: "Execute CDSS pure function",    auth: "Stateless" },
  { step: "3", method: "POST", path: "/twins/{id}/events/",              note: "Write score back to stream",    auth: "Owner Auth" },
  { step: "4", method: "POST", path: "/twins/{id}/alert-rules/evaluate", note: "Fire platform escalation rule", auth: "Owner Auth" },
  { step: "5", method: "GET",  path: "/provider/twins/{id}/inspector",   note: "Fetch organ snapshot",          auth: "Grant Auth" },
];

export default function HowItWorksPage() {
  return (
    <div className="page fade-in">

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 760 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 4, background: "var(--teal-dim)", color: "var(--teal)", border: "1px solid rgba(23,184,151,.3)" }}>Deterministic CDSS</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 4, background: "#f0f6ff", color: "#3b82d4", border: "1px solid #bfdbfe" }}>LOINC Standardized</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 4, background: "var(--amber-bg)", color: "var(--amber)", border: "1px solid rgba(212,150,10,.3)" }}>Server-Side Escalation</span>
          </div>
          <h1 className="section-title" style={{ fontSize: 36, lineHeight: 1.2 }}>
            Continuous Sepsis Surveillance via Deterministic Digital Twin State Machines
          </h1>
          <p className="section-sub">
            How the Ontomorph Engine aggregates asynchronous telemetry, evaluates Royal College
            of Physicians (NEWS2) decision rules, and fires server-side clinical alerts —
            from isolated vital logs to automated, multi-parameter escalation in seconds.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
            <Link href="/dashboard"><button className="btn-dark btn-lg">Open dashboard →</button></Link>
            <Link href="/the-pipeline"><button className="btn-outline btn-lg">See the full pipeline</button></Link>
          </div>
        </div>
      </section>

      {/* ── Section 1: 4-Stage Pipeline ───────────────────────────────────── */}
      <section className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div className="section-inner">
          <div className="section-eyebrow">Section 1 — The Data Pipeline</div>
          <h2 className="section-title">4-Stage State Machine</h2>
          <p className="section-sub">Each stage is a discrete, verifiable API call. No stage is mocked. No logic lives in the frontend.</p>

          {/* Flow arrow strip */}
          <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 36, flexWrap: "wrap" }}>
            {stages.map((s, i) => (
              <div key={s.num} style={{ display: "flex", alignItems: "center", flex: 1, minWidth: 140 }}>
                <div style={{
                  flex: 1, background: "var(--bg)", border: "1px solid var(--border)",
                  borderRadius: 10, padding: "12px 10px",
                }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--teal)", letterSpacing: "0.5px", marginBottom: 4 }}>{s.num}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)", marginBottom: 5, lineHeight: 1.3 }}>{s.title}</div>
                  <code style={{ fontSize: 10, color: "var(--muted)", fontFamily: "monospace", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.endpoint}</code>
                </div>
                {i < stages.length - 1 && (
                  <div style={{ fontSize: 14, color: "var(--border-2)", padding: "0 6px", flexShrink: 0 }}>►</div>
                )}
              </div>
            ))}
          </div>

          {/* Detail cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            {stages.map(s => (
              <div key={s.num} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 12, padding: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <span style={{ fontSize: 28, fontWeight: 800, color: "var(--border-2)", letterSpacing: "-1px", lineHeight: 1 }}>{s.num}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 4, background: s.authBg, color: s.authColor, border: `1px solid ${s.authBorder}` }}>{s.auth}</span>
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", margin: "0 0 8px" }}>{s.title}</h3>
                <code style={{ display: "block", fontSize: 11, fontFamily: "monospace", color: "#3b82d4", background: "#f0f6ff", border: "1px solid #bfdbfe", borderRadius: 5, padding: "5px 9px", marginBottom: 12 }}>{s.endpoint}</code>
                <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.65, margin: "0 0 14px" }}>{s.desc}</p>
                <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderLeft: "3px solid #3b82d4", borderRadius: 6, padding: "10px 12px" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#3b82d4", letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: 4 }}>Clinical significance</div>
                  <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, margin: 0 }}>{s.clinical}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Section 2: NEWS2 Parameter Table ──────────────────────────────── */}
      <section className="section">
        <div className="section-inner">
          <div className="section-eyebrow">Section 2 — Clinical Instrument</div>
          <h2 className="section-title">The 7 NEWS2 Parameters</h2>
          <p className="section-sub">
            National Early Warning Score 2 — UK Royal College of Physicians standard since 2017.
            Trigger thresholds indicate when a single parameter reaches 3 points (urgent review).
          </p>
          <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid var(--border)", marginBottom: 20 }}>
            <table className="prose-table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th>Vital Parameter</th>
                  <th>LOINC Code</th>
                  <th>Score 3 Trigger</th>
                  <th>Clinical Target Range</th>
                </tr>
              </thead>
              <tbody>
                {news2Params.map((row, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{row.vital}</td>
                    <td><code style={{ fontSize: 12, fontFamily: "monospace", color: "#3b82d4", background: "#f0f6ff", padding: "2px 6px", borderRadius: 4 }}>{row.loinc}</code></td>
                    <td style={{ color: "var(--bad)", fontWeight: 600 }}>{row.trigger}</td>
                    <td style={{ color: "var(--teal)" }}>{row.target}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: 13, color: "var(--muted)", padding: "12px 16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8 }}>
            Platform alert-rule threshold: <strong style={{ color: "var(--text)" }}>NEWS2 ≥ 5</strong> OR any single parameter scoring 3 →
            <span style={{ color: "var(--bad)", marginLeft: 6, fontWeight: 600 }}>Urgent senior review required</span>
          </div>
        </div>
      </section>

      {/* ── Section 3: Architecture & API Transparency ────────────────────── */}
      <section className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div className="section-inner">
          <div className="section-eyebrow">Section 3 — Architecture Transparency</div>
          <h2 className="section-title">Endpoint Chain Under the Hood</h2>
          <p className="section-sub">
            Every call below is schema-verified against the published Ontomorph OpenAPI spec.
            Owner auth (steps 1–4) and provider/grant auth (step 5) are separate credential paths.
          </p>

          {/* Terminal block */}
          <div style={{ background: "var(--text)", borderRadius: 10, marginBottom: 24, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", background: "rgba(255,255,255,.06)", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
              {["#dc2626","#d4960a","#17b897"].map(c => <span key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c, flexShrink: 0 }} />)}
              <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,.3)", letterSpacing: "0.5px", marginLeft: 6 }}>ENGINE PIPELINE VERIFICATION</span>
            </div>
            <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 8 }}>
              {pipeline.map((p, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "monospace", fontSize: 12, flexWrap: "wrap" }}>
                  <span style={{ color: "rgba(255,255,255,.2)", flexShrink: 0 }}>{i < pipeline.length - 1 ? "├──" : "└──"}</span>
                  <span style={{ color: "rgba(255,255,255,.3)", flexShrink: 0 }}>[{p.step}]</span>
                  <span style={{ color: "#d4960a", fontWeight: 700, flexShrink: 0, minWidth: 36 }}>{p.method}</span>
                  <span style={{ color: "#3b82d4", flexShrink: 0 }}>{p.path}</span>
                  <span style={{ color: "rgba(255,255,255,.2)", flexShrink: 0 }}>--&gt;</span>
                  <span style={{ color: "rgba(255,255,255,.6)" }}>{p.note}</span>
                  <span style={{ color: "rgba(255,255,255,.25)", fontSize: 11, marginLeft: "auto" }}>({p.auth})</span>
                </div>
              ))}
            </div>
          </div>

          {/* Auth path cards */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ background: "var(--teal-dim)", border: "1px solid rgba(23,184,151,.3)", borderRadius: 10, padding: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Owner Auth · Steps 1–4</div>
              <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>
                Standard Bearer token auth. Used for writing events onto the twin, calling the CDSS
                calculator, and evaluating alert-rules. Your telemetry simulator uses this path for
                all live data ingestion.
              </p>
            </div>
            <div style={{ background: "#f3f0ff", border: "1px solid #ddd6fe", borderRadius: 10, padding: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Grant Auth · Step 5</div>
              <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>
                Provider/inspector endpoint is grant-gated — a separate credential path from owner auth.
                Returns <code style={{ fontSize: 11 }}>aiRisk</code> the platform already computed per
                organ structure (lungs, heart, kidneys). You render it; the logic is theirs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 760, textAlign: "center" }}>
          <h2 className="section-title" style={{ marginBottom: 8 }}>Ready to run the pipeline?</h2>
          <p className="section-sub" style={{ margin: "0 auto 24px", textAlign: "center" }}>
            Create a twin, log vitals, score NEWS2, and watch the alert-rule fire.
          </p>
          <Link href="/dashboard">
            <button className="btn-dark btn-lg">Open the dashboard →</button>
          </Link>
        </div>
      </section>

    </div>
  );
}
