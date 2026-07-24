import Link from "next/link";

// ── Data ──────────────────────────────────────────────────────────────────────

const stages = [
  {
    num: "01", title: "Telemetry Stream Ingestion",
    endpoint: "POST /twins/{id}/events/",
    auth: "Owner Auth", authColor: "var(--amber)", authBg: "var(--amber-bg)", authBorder: "rgba(212,150,10,.3)",
    desc: "Raw biometric readings (Heart Rate, Respiratory Rate, Blood Pressure, SpO₂, Temperature, AVPU Consciousness, Supplemental O₂) are written into the twin's event timeline as discrete LOINC-coded events.",
    clinical: "Vital signs rarely deteriorate simultaneously. Storing readings as discrete timeline events preserves historical trends without overwriting baseline context.",
  },
  {
    num: "02", title: "Stateless CDSS Evaluation",
    endpoint: "POST /v1/cdss/calculate-news2",
    auth: "CDSS — pure function", authColor: "#3b82d4", authBg: "#f0f6ff", authBorder: "#bfdbfe",
    desc: "The application pulls the latest state snapshot and passes all 7 parameters into the stateless NEWS2 Clinical Decision Support engine. Returns { total, risk, components, escalation, monitoringFrequency }.",
    clinical: "Removes human cognitive bias. Instead of evaluating a single parameter spike (e.g. HR at 110 bpm), the engine scores multi-system drift as a unified aggregate risk.",
  },
  {
    num: "03", title: "Score Writeback & Audit Trail",
    endpoint: "POST /twins/{id}/events/",
    auth: "Owner Auth", authColor: "var(--amber)", authBg: "var(--amber-bg)", authBorder: "rgba(212,150,10,.3)",
    desc: "The calculated NEWS2 score (0–20) and risk tier are written back to the twin as an independent metric event (NEWS2_TOTAL). The score now has a history, not just a one-off API response.",
    clinical: "Creates an immutable, time-stamped clinical record of deteriorating patient status — available for handover documentation and audit logging.",
  },
  {
    num: "04", title: "Automated Server-Side Escalation",
    endpoint: "POST /twins/{id}/alert-rules/evaluate",
    auth: "Owner Auth", authColor: "var(--amber)", authBg: "var(--amber-bg)", authBorder: "rgba(212,150,10,.3)",
    desc: "A platform-level threshold rule (operator: gte, thresholdValue: 5) is evaluated directly by the twin core engine — not a frontend if-statement. Fires immediately when NEWS2 ≥ 5 or any single parameter scores 3.",
    clinical: "Escalation is handled by the core platform architecture, ensuring immediate, reliable alerts during critical patient decay — independent of any UI state.",
  },
];

const pipelineSteps = [
  { num: "01", title: "Write each vital as an event",           endpoint: "POST /twins/{id}/events/",              auth: "Owner-authed",                   body: "Required fields: eventType, occurredAt, title. The clinical value lives in data (e.g. { code: \"HR\", value: 115, unit: \"bpm\" }). One call per reading.", isGrantGated: false, isStretch: false },
  { num: "02", title: "Score it with the real NEWS2 calculator", endpoint: "POST /v1/cdss/calculate-news2",         auth: "Pure function — no twin read/write", body: "Takes seven values: respiratoryRate, oxygenSaturation, supplementalOxygen, temperature, systolicBP, heartRate, consciousness (AVPU). Stateless by design.", isGrantGated: false, isStretch: false },
  { num: "03", title: "Write the score back onto the twin",      endpoint: "POST /twins/{id}/events/",              auth: "Owner-authed",                   body: "Take the NEWS2 total and write it as its own event ({ code: \"NEWS2_TOTAL\", value: total }). Now the score has a history — which is what makes step 4 possible.", isGrantGated: false, isStretch: false },
  { num: "04", title: "Set an alert-rule on the score",          endpoint: "POST /twins/{id}/alert-rules/evaluate", auth: "Owner-authed",                   body: "ruleType: absolute_threshold, operator: gte, thresholdValue: 5. This turns \"we computed a number\" into \"the platform escalated automatically\".", isGrantGated: false, isStretch: false },
  { num: "05", title: "Highlight affected organs",               endpoint: "GET /provider/twins/{id}/inspector",    auth: "Grant-gated",                    body: "Returns structureName, biomarkers[], and aiRisk the platform computed per organ structure (lungs, kidneys, heart). You render it; the logic is theirs.", isGrantGated: true, isStretch: false },
  { num: "06 ✦", title: "What-if simulation (stretch)",         endpoint: "POST /provider/twins/{id}/simulations", auth: "Grant-gated",                    body: "bp_trajectory is the most likely to resolve on sandbox. Treat as a bonus — not a guarantee. Have plain-language fallback ready.", isGrantGated: true, isStretch: true },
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

const personas = [
  { role: "Ward & Bedside Nurses",       icon: "🩺", badge: "Frontline Surveillance", problem: "Busy shifts make it difficult to manually notice subtle, multi-vital parameter drift across multiple patients.", solution: "Continuously logs vital events into a single digital twin, automatically calculating aggregate NEWS2 deterioration scores without adding administrative burden." },
  { role: "Rapid Response & ICU Teams",  icon: "🚨", badge: "Pre-Crisis Escalation",  problem: "Often notified too late — after a patient has already crossed into severe septic shock or respiratory distress.", solution: "Automated engine-level alert rules fire immediate escalation warnings when risk scores breach clinical thresholds (NEWS2 ≥ 5)." },
  { role: "Clinical Directors & CMOs",   icon: "🏥", badge: "Governance & Outcomes",  problem: "High hospital mortality rates and expensive, unplanned ICU admissions caused by delayed risk recognition.", solution: "Provides a deterministic, audit-ready event timeline backed by validated Royal College of Physicians scoring standards." },
];

const pillars = [
  { num: "01", tag: "VALIDATED CDSS",   title: "Deterministic Rules",        body: "We explicitly use NEWS2 — the Royal College of Physicians' internationally recognised decision standard — rather than unverified machine learning models. Clinicians must understand the exact math behind every alert." },
  { num: "02", tag: "IMMUTABLE STATE",  title: "Event-Driven History",       body: "Every vital log, calculated score, and rule evaluation is stored as a persistent event in the twin's history stream, ensuring an audit-ready clinical record for handovers and compliance." },
  { num: "03", tag: "ENGINE ALERTING", title: "Server-Side Escalation",     body: "Critical alerts must not depend on client-side browser code. Escalation rules are evaluated directly on the core platform API the second thresholds (NEWS2 ≥ 5) are crossed." },
];

const whoMetrics = [
  { num: "7",     label: "Vital parameters",    sub: "Tracked continuously per patient reading" },
  { num: "NEWS2", label: "Clinical standard",    sub: "UK Royal College of Physicians — not an invented score" },
  { num: "≥ 5",  label: "Escalation threshold", sub: "Or any single parameter scoring 3 — urgent review" },
  { num: "0",     label: "Mocked responses",     sub: "Every API call hits the real Ontomorph platform" },
];

const footprint = [
  { label: "Twin Core",          detail: "Patient-owned digital twin — event timeline, profile, alert-rules" },
  { label: "CDSS Engine",        detail: "POST /v1/cdss/calculate-news2 — stateless, pure NEWS2 function" },
  { label: "LOINC Standards",    detail: "All vitals tagged with standardised LOINC codes" },
  { label: "Alert Rules",        detail: "Server-side threshold evaluation — not frontend if-statements" },
  { label: "Provider Inspector", detail: "Grant-gated organ-level aiRisk snapshot per FMA structure" },
];

const apiChain = [
  { step: "1", method: "POST", path: "/twins/{id}/events/",              note: "Ingest telemetry",              auth: "Owner Auth" },
  { step: "2", method: "POST", path: "/v1/cdss/calculate-news2",         note: "Execute CDSS pure function",    auth: "Stateless" },
  { step: "3", method: "POST", path: "/twins/{id}/events/",              note: "Write score back to stream",    auth: "Owner Auth" },
  { step: "4", method: "POST", path: "/twins/{id}/alert-rules/evaluate", note: "Fire platform escalation rule", auth: "Owner Auth" },
  { step: "5", method: "GET",  path: "/provider/twins/{id}/inspector",   note: "Fetch organ snapshot",          auth: "Grant Auth" },
];

// ── Page ──────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="page fade-in">

      {/* ════════════════════════════════════════════════════════════════════
          HERO — split layout
      ════════════════════════════════════════════════════════════════════ */}
      <section className="hero">

        {/* Full-bleed background image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-bg-img" src="/hero-bg.jpg" alt="" aria-hidden="true" />

        {/* Text overlay — left side */}
        <div className="hero-left">
          <div className="hero-eyebrow">
            <div className="dot" />
            Watching · 1 twin · 7 vitals · live NEWS2 scoring
          </div>
          <h1 className="hero-title">
            Continuous Sepsis<br />Surveillance via<br />Digital Twin State<br />Machines
          </h1>
          <p className="hero-sub">
            TwinSense streams real-time vitals into the Ontomorph Twin Engine,
            scores deterioration with the NHS-validated NEWS2 algorithm, and fires
            server-side clinical alerts before a nurse has to piece it together at 3&nbsp;am.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 28 }}>
            {[
              { label: "Deterministic CDSS",    bg: "rgba(23,184,151,.18)",  color: "#7ff8e2", border: "rgba(94,240,212,.35)" },
              { label: "LOINC Standardized",     bg: "rgba(59,130,212,.18)",  color: "#93c5fd", border: "rgba(59,130,212,.4)" },
              { label: "Server-Side Escalation", bg: "rgba(212,150,10,.18)", color: "#fcd34d", border: "rgba(212,150,10,.4)" },
            ].map(b => (
              <span key={b.label} style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 4, background: b.bg, color: b.color, border: `1px solid ${b.border}`, backdropFilter: "blur(4px)" }}>{b.label}</span>
            ))}
          </div>
          <div className="hero-actions">
            <Link href="/login"><button className="btn-amber btn-lg">Get started</button></Link>
            <Link href="/how-it-works"><button className="btn-outline btn-lg">How it works</button></Link>
          </div>
          {/* Inline stats strip */}
          <div className="hero-stats">
            {[
              { num: "7",         label: "API endpoints chained" },
              { num: "NEWS2",     label: "NHS-validated score" },
              { num: "Steps 1–4", label: "Core pipeline" },
              { num: "0",         label: "Mocked responses" },
            ].map(s => (
              <div key={s.label}>
                <div className="hero-stat-num">{s.num}</div>
                <div className="hero-stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

      </section>

      {/* ════════════════════════════════════════════════════════════════════
          SECTION 1 — HOW IT WORKS (all three sub-sections unified)
      ════════════════════════════════════════════════════════════════════ */}
      <section id="how-it-works" className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", scrollMarginTop: "var(--nav-h)" }}>
        <div className="section-inner">

          {/* ── Sub-section 1: 4-Stage State Machine ── */}
          <div className="section-eyebrow">How It Works — The Data Pipeline</div>
          <h2 className="section-title">4-Stage Deterministic State Machine</h2>
          <p className="section-sub">Each stage is a discrete, verifiable API call. No stage is mocked. No logic lives in the frontend.</p>

          {/* Flow arrow strip */}
          <div style={{ display: "flex", alignItems: "center", marginBottom: 36, flexWrap: "wrap" }}>
            {stages.map((s, i) => (
              <div key={s.num} style={{ display: "flex", alignItems: "center", flex: 1, minWidth: 140 }}>
                <div style={{ flex: 1, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 10px" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--teal)", letterSpacing: "0.5px", marginBottom: 4 }}>{s.num}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)", marginBottom: 5, lineHeight: 1.3 }}>{s.title}</div>
                  <code style={{ fontSize: 10, color: "var(--muted)", fontFamily: "monospace", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.endpoint}</code>
                </div>
                {i < stages.length - 1 && <div style={{ fontSize: 14, color: "var(--border-2)", padding: "0 6px", flexShrink: 0 }}>►</div>}
              </div>
            ))}
          </div>

          {/* Detail cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16, marginBottom: 56 }}>
            {stages.map(s => (
              <div key={s.num} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 12, padding: 20 }}>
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

          {/* ── Sub-section 2: The 7 NEWS2 Parameters ── */}
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 48, marginBottom: 56 }}>
            <div className="section-eyebrow">How It Works — Clinical Instrument</div>
            <h2 className="section-title">The 7 NEWS2 Parameters</h2>
            <p className="section-sub">
              National Early Warning Score 2 — UK Royal College of Physicians standard since 2017.
              Trigger thresholds indicate when a single parameter reaches 3 points (urgent review).
            </p>
            <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid var(--border)", marginBottom: 16 }}>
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
            <div style={{ fontSize: 13, color: "var(--muted)", padding: "12px 16px", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8 }}>
              Platform alert-rule threshold: <strong style={{ color: "var(--text)" }}>NEWS2 ≥ 5</strong> OR any single parameter scoring 3 →
              <span style={{ color: "var(--bad)", marginLeft: 6, fontWeight: 600 }}>Urgent senior review required</span>
            </div>
          </div>

          {/* ── Sub-section 3: Architecture Transparency ── */}
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 48 }}>
            <div className="section-eyebrow">How It Works — Architecture Transparency</div>
            <h2 className="section-title">Endpoint Chain Under the Hood</h2>
            <p className="section-sub">
              Every call is schema-verified against the published Ontomorph OpenAPI spec.
              Owner auth (steps 1–4) and provider/grant auth (step 5) are separate credential paths.
              Nothing is mocked.
            </p>

            {/* Terminal */}
            <div style={{ background: "var(--text)", borderRadius: 10, marginBottom: 24, overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", background: "rgba(255,255,255,.06)", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
                {["#dc2626","#d4960a","#17b897"].map(c => <span key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c, flexShrink: 0 }} />)}
                <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,.3)", letterSpacing: "0.5px", marginLeft: 6 }}>ENGINE PIPELINE VERIFICATION</span>
              </div>
              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 8 }}>
                {apiChain.map((p, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "monospace", fontSize: 12, flexWrap: "wrap" }}>
                    <span style={{ color: "rgba(255,255,255,.2)", flexShrink: 0 }}>{i < apiChain.length - 1 ? "├──" : "└──"}</span>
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

        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          SECTION 2 — WHO IT IS FOR: 3 Personas
      ════════════════════════════════════════════════════════════════════ */}
      <section id="who-is-it-for" className="section" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="section-inner">
          <div className="section-eyebrow">Who It Is For</div>
          <h2 className="section-title">Built for high-stakes clinical environments</h2>
          <p className="section-sub">Three distinct clinical roles. One continuous surveillance pipeline.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            {personas.map((p, i) => (
              <div key={i} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 14, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 28 }}>{p.icon}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 4, background: "var(--teal-dim)", color: "var(--teal)", border: "1px solid rgba(23,184,151,.3)", letterSpacing: "0.4px" }}>{p.badge}</span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", margin: 0 }}>{p.role}</h3>
                <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "12px 14px" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: 6 }}>Challenge</div>
                  <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.65, margin: 0 }}>{p.problem}</p>
                </div>
                <div style={{ background: "var(--teal-dim)", border: "1px solid rgba(23,184,151,.25)", borderRadius: 8, padding: "12px 14px" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--teal)", letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: 6 }}>Solution</div>
                  <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.65, margin: 0 }}>{p.solution}</p>
                </div>
              </div>
            ))}
          </div>

          {/* ── Impact Metrics strip ────────────────────────────────────── */}
          <div style={{ marginTop: 40 }}>
            <div className="section-eyebrow">Clinical Value &amp; Impact</div>
            <h3 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)", margin: "0 0 8px" }}>Why continuous twin tracking matters</h3>
            <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 24 }}>
              Every number maps directly to a platform endpoint or clinical standard — not a marketing claim.
            </p>
            <div className="stats-strip" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "28px 40px" }}>
              {whoMetrics.map(m => (
                <div className="stat-item" key={m.label}>
                  <div className="stat-num">{m.num}</div>
                  <div className="stat-label" style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginTop: 4 }}>{m.label}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3, maxWidth: 130, lineHeight: 1.4 }}>{m.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          SECTION 3 — THE PIPELINE: 6 Endpoints
      ════════════════════════════════════════════════════════════════════ */}
      <section id="the-pipeline" className="section" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="section-inner">
          <div className="section-eyebrow">The Pipeline</div>
          <h2 className="section-title">Six real endpoints. Fully chained.</h2>
          <p className="section-sub">
            Steps 1–4 use owner-auth and are a complete demoable product on their own.
            Step 5 needs a provider grant — a separate credential path.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {pipelineSteps.map(step => (
              <div key={step.num} style={{
                background: step.isStretch ? "var(--surface)" : "var(--bg)",
                border: "1px solid var(--border)",
                borderLeft: `4px solid ${step.isStretch ? "var(--muted)" : step.isGrantGated ? "#7c5cd8" : "var(--amber)"}`,
                borderRadius: 12, padding: "20px 24px",
                opacity: step.isStretch ? 0.8 : 1,
              }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: "var(--muted)", minWidth: 36, paddingTop: 2 }}>{step.num}</span>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                      <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>{step.title}</h3>
                      {step.isGrantGated && !step.isStretch && <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 4, background: "#f3f0ff", color: "#7c5cd8", border: "1px solid #ddd6fe" }}>GRANT-GATED</span>}
                      {step.isStretch && <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 4, background: "var(--surface)", color: "var(--muted)", border: "1px solid var(--border)" }}>STRETCH</span>}
                    </div>
                    <code style={{ display: "block", fontSize: 12, color: "#3b82d4", background: "#f0f6ff", borderRadius: 6, padding: "5px 9px", marginBottom: 8, fontFamily: "monospace" }}>{step.endpoint}</code>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 4, marginBottom: 8, display: "inline-block", background: step.isGrantGated ? "#f3f0ff" : "#fdf8ed", color: step.isGrantGated ? "#7c5cd8" : "#b45309", border: `1px solid ${step.isGrantGated ? "#ddd6fe" : "#fde68a"}` }}>{step.auth}</span>
                    <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>{step.body}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          SECTION 5 — ABOUT US: Mission + Pillars + Footprint
      ════════════════════════════════════════════════════════════════════ */}
      <section id="about-us" className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", scrollMarginTop: "var(--nav-h)" }}>
        <div className="section-inner" style={{ maxWidth: 760 }}>
          <div className="section-eyebrow">About Us</div>
          <h2 className="section-title">Bridging Clinical Reality &amp; Digital Twin Intelligence</h2>
          <blockquote style={{ fontSize: 17, fontWeight: 600, color: "var(--text)", lineHeight: 1.65, borderLeft: "4px solid var(--teal)", paddingLeft: 20, margin: "0 0 24px" }}>
            "Hospital wards don&apos;t fail because clinicians don&apos;t care — they fail because human
            attention cannot continuously monitor subtle, multi-parameter drift across dozens of patients."
          </blockquote>
          <p style={{ fontSize: 16, color: "var(--text-2)", lineHeight: 1.8, marginBottom: 16 }}>
            Hospital wards don&apos;t miss sepsis because clinicians lack expertise — they miss it because
            multi-parameter vital drift happens slowly across isolated charts.
          </p>
          <p style={{ fontSize: 16, color: "var(--text-2)", lineHeight: 1.8 }}>
            SepsisTwin.AI was built to convert static biometric logs into a continuous telemetry engine.
            By streaming real-time vitals into the Ontomorph Twin Engine, we calculate validated clinical
            risk scores and fire server-side alerts before physical collapse occurs — turning asynchronous,
            isolated readings into actionable clinical guardrails.
          </p>
        </div>
      </section>

      {/* Engineering Pillars */}
      <section className="section">
        <div className="section-inner">
          <div className="section-eyebrow">Engineering Principles</div>
          <h2 className="section-title">Built on Three Non-Negotiables</h2>
          <p className="section-sub">Every architectural decision traces back to one question: would a senior clinician trust this alert at 3&nbsp;am?</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            {pillars.map(p => (
              <div key={p.num} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 12, padding: 24 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <span style={{ fontSize: 28, fontWeight: 800, color: "var(--border-2)", letterSpacing: "-1px", lineHeight: 1 }}>{p.num}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 4, background: "var(--teal-dim)", color: "var(--teal)", border: "1px solid rgba(23,184,151,.3)", letterSpacing: "0.4px" }}>{p.tag}</span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", margin: "0 0 10px" }}>{p.title}</h3>
                <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          SECTION 6 — Platform Footprint: Built Directly on Ontomorph
      ════════════════════════════════════════════════════════════════════ */}
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 760 }}>
          <div className="section-eyebrow">Platform Footprint</div>
          <h2 className="section-title">Built Directly on Ontomorph</h2>
          <p className="section-sub">
            Built on Twin Core, CDSS algorithms, and LOINC data standards.
            Nothing is mocked. Every endpoint is schema-verified from the published spec.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 0, border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            {footprint.map((f, i) => (
              <div key={f.label} style={{ display: "flex", alignItems: "flex-start", gap: 16, padding: "14px 20px", borderBottom: i < footprint.length - 1 ? "1px solid var(--border)" : "none", background: i % 2 === 0 ? "var(--bg)" : "var(--surface)" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--teal)", minWidth: 150, paddingTop: 1 }}>{f.label}</span>
                <span style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.6 }}>{f.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          FINAL CTA
      ════════════════════════════════════════════════════════════════════ */}
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 760, textAlign: "center" }}>
          <h2 className="section-title">Ready to run the pipeline?</h2>
          <p className="section-sub" style={{ margin: "0 auto 28px", textAlign: "center" }}>
            Create a twin, log vitals, score NEWS2, and watch the alert-rule fire.
            Every call hits the real Ontomorph API — nothing is mocked.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/login"><button className="btn-amber btn-lg">Sign in to get started →</button></Link>
          </div>
          <div style={{ marginTop: 20, fontSize: 12, color: "var(--muted)" }}>
            Powered by Ontomorph Twin Core &amp; CDSS API · Built for Speed &amp; Clinical Authenticity
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="footer">
        <div>
          <div className="footer-logo">TwinSense</div>
          <div className="footer-byline">Sepsis early-warning on the Ontomorph patient-owned digital twin platform. Built for the Ontomorph hackathon.</div>
        </div>
        <div className="footer-links">
          <a href="#how-it-works" className="footer-link">How It Works</a>
          <a href="#who-is-it-for" className="footer-link">Who It Is For</a>
          <a href="#the-pipeline"  className="footer-link">The Pipeline</a>
          <a href="#about-us"      className="footer-link">About Us</a>
          <Link href="/login"      className="footer-link">Sign in</Link>
        </div>
      </footer>

    </div>
  );
}
