import Link from "next/link";
import HashScroller from "@/components/HashScroller";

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
      <HashScroller />

      {/* ════════════════════════════════════════════════════════════════════
          HERO — split layout
      ════════════════════════════════════════════════════════════════════ */}
      <section className="hero">

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-bg-img" src="/hero-bg.jpg" alt="" aria-hidden="true" />

        <div className="hero-left">

          {/* Announcement pill — like the reference "We raised $1M" badge */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(23,184,151,.1)", border: "1px solid rgba(23,184,151,.3)", borderRadius: 999, padding: "5px 14px 5px 6px", marginBottom: 28 }}>
            <span style={{ background: "var(--teal)", borderRadius: 999, fontSize: 10, fontWeight: 700, color: "#fff", padding: "2px 8px", letterSpacing: "0.4px" }}>NEW</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,.75)", letterSpacing: "0.2px" }}>Built on Ontomorph Twin Core · Hackathon 2025</span>
          </div>

          <h1 className="hero-title">
            Continuous Sepsis<br />Surveillance via<br />Digital Twin State<br />Machines
          </h1>
          <p className="hero-sub">
            TwinSense streams real-time vitals into the Ontomorph Twin Engine,
            scores deterioration with the NHS-validated NEWS2 algorithm, and fires
            server-side clinical alerts before a nurse has to piece it together at 3&nbsp;am.
          </p>
          <div className="hero-actions" style={{ marginBottom: 16 }}>
            <Link href="/login"><button className="btn-teal btn-lg">Get started →</button></Link>
            <a href="#how-it-works"><button className="btn-lg" style={{ background: "rgba(255,255,255,.08)", color: "#f0f0f0", border: "1px solid rgba(255,255,255,.15)" }}>How it works</button></a>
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

      {/* ── Ticker strip ──────────────────────────────────────────────────── */}
      <div className="ticker-wrap" aria-hidden="true">
        <div className="ticker-track">
          {[...Array(2)].map((_, pass) =>
            ["Real-Time Vitals", "NEWS2 Scoring", "LOINC Standards", "Server-Side Escalation", "Digital Twin Engine", "Sepsis Detection", "Audit Trail", "Deterministic CDSS", "Zero Mocked Responses", "Ontomorph Platform"].map((tag, i) => (
              <span key={`${pass}-${i}`} className="ticker-item">
                <span className="ticker-dot" />
                {tag}
              </span>
            ))
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          SECTION 1 — HOW IT WORKS (all three sub-sections unified)
      ════════════════════════════════════════════════════════════════════ */}
      <section id="how-it-works" className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", scrollMarginTop: "var(--nav-h)" }}>
        <div className="section-inner">

          {/* ── Sub-section 1: 4-Stage State Machine — reference bento layout ── */}
          {/* Two-column split: heading left, bento card grid right */}
          <div style={{ display: "grid", gridTemplateColumns: "minmax(220px, 1fr) 2fr", gap: 48, alignItems: "start", marginBottom: 56 }}>

            {/* LEFT — sticky heading */}
            <div style={{ paddingTop: 8 }}>
              <div className="section-eyebrow">How It Works — The Data Pipeline</div>
              <h2 className="section-title" style={{ fontSize: "clamp(26px,3vw,38px)" }}>4-Stage Deterministic State Machine</h2>
              <p style={{ fontSize: 15, color: "var(--text-2)", lineHeight: 1.75, marginTop: 12 }}>
                Each stage is a discrete, verifiable API call. No stage is mocked. No logic lives in the frontend.
              </p>
            </div>

            {/* RIGHT — bento 2×2 grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {stages.map((s, i) => {
                const featured = i === 1; // card 02 is the "active" dark card
                return (
                  <div key={s.num} style={{
                    background: featured ? "#111111" : "var(--bg)",
                    border: featured ? "1px solid #2a2a2a" : "1px solid var(--border)",
                    borderRadius: 16,
                    padding: 24,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    position: "relative",
                    overflow: "hidden",
                  }}>
                    {/* Step number watermark */}
                    <span style={{
                      position: "absolute", top: 12, right: 16,
                      fontSize: 48, fontWeight: 900, lineHeight: 1,
                      color: featured ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.04)",
                      letterSpacing: "-2px", userSelect: "none",
                    }}>{s.num}</span>

                    {/* Auth badge — no background, just text */}
                    <span style={{
                      fontSize: 10, fontWeight: 700, letterSpacing: "0.5px",
                      width: "fit-content",
                      color: featured ? "var(--teal)" : "var(--muted)",
                    }}>{s.auth}</span>

                    {/* Title */}
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: featured ? "#ffffff" : "var(--text)", lineHeight: 1.3 }}>{s.title}</h3>

                    {/* Endpoint */}
                    <code style={{
                      fontSize: 11, fontFamily: "monospace",
                      color: featured ? "var(--teal)" : "var(--teal)",
                      background: featured ? "rgba(23,184,151,.1)" : "var(--teal-dim)",
                      border: "1px solid rgba(23,184,151,.2)",
                      borderRadius: 5, padding: "4px 9px", display: "block",
                    }}>{s.endpoint}</code>

                    {/* Description bullets — teal check + text */}
                    <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
                      {s.desc.split(". ").filter(Boolean).slice(0, 2).map((line, j) => (
                        <li key={j} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, color: featured ? "rgba(255,255,255,.7)" : "var(--text-2)", lineHeight: 1.55 }}>
                          <span style={{ color: "var(--teal)", fontWeight: 700, fontSize: 13, flexShrink: 0, marginTop: 1 }}>✓</span>
                          <span>{line.replace(/\.$/, "")}.</span>
                        </li>
                      ))}
                    </ul>

                    {/* Clinical significance */}
                    <div style={{
                      marginTop: "auto",
                      paddingTop: 10,
                      borderTop: `1px solid ${featured ? "rgba(255,255,255,.08)" : "var(--border)"}`,
                      fontSize: 11,
                      color: featured ? "rgba(255,255,255,.45)" : "var(--muted)",
                      lineHeight: 1.55,
                    }}>
                      <span style={{ fontWeight: 700, color: featured ? "var(--teal)" : "var(--teal)", textTransform: "uppercase", letterSpacing: "0.4px", fontSize: 10, display: "block", marginBottom: 3 }}>Clinical significance</span>
                      {s.clinical}
                    </div>
                  </div>
                );
              })}
            </div>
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
                      <td><code style={{ fontSize: 12, fontFamily: "monospace", color: "var(--teal)", background: "var(--teal-dim)", padding: "2px 6px", borderRadius: 4 }}>{row.loinc}</code></td>
                      <td style={{ color: "var(--bad)", fontWeight: 600 }}>{row.trigger}</td>
                      <td style={{ color: "var(--teal)" }}>{row.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ fontSize: 13, color: "var(--muted)", padding: "12px 16px", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8 }}>
              Platform alert-rule threshold: <strong style={{ color: "var(--teal)" }}>NEWS2 ≥ 5</strong> OR any single parameter scoring 3 →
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
            <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 10, marginBottom: 24, overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", background: "rgba(255,255,255,.04)", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
                {["#dc2626","#d4960a","#17b897"].map(c => <span key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c, flexShrink: 0 }} />)}
                <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,.3)", letterSpacing: "0.5px", marginLeft: 6 }}>ENGINE PIPELINE VERIFICATION</span>
              </div>
              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 8 }}>
                {apiChain.map((p, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "monospace", fontSize: 12, flexWrap: "wrap" }}>
                    <span style={{ color: "rgba(255,255,255,.2)", flexShrink: 0 }}>{i < apiChain.length - 1 ? "├──" : "└──"}</span>
                    <span style={{ color: "rgba(255,255,255,.3)", flexShrink: 0 }}>[{p.step}]</span>
                    <span style={{ color: "#d4960a", fontWeight: 700, flexShrink: 0, minWidth: 36 }}>{p.method}</span>
                    <span style={{ color: "var(--teal)", flexShrink: 0 }}>{p.path}</span>
                    <span style={{ color: "rgba(255,255,255,.2)", flexShrink: 0 }}>--&gt;</span>
                    <span style={{ color: "rgba(255,255,255,.6)" }}>{p.note}</span>
                    <span style={{ color: "rgba(255,255,255,.25)", fontSize: 11, marginLeft: "auto" }}>({p.auth})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Auth path cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div style={{ background: "var(--teal-dim)", border: "1px solid rgba(23,184,151,.25)", borderLeft: "3px solid var(--teal)", borderRadius: 10, padding: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--teal)", marginBottom: 8 }}>Owner Auth · Steps 1–4</div>
                <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>
                  Standard Bearer token auth. Used for writing events onto the twin, calling the CDSS
                  calculator, and evaluating alert-rules. Your telemetry simulator uses this path for
                  all live data ingestion.
                </p>
              </div>
              <div style={{ background: "#f3f0ff", border: "1px solid #ddd6fe", borderLeft: "3px solid #7c5cd8", borderRadius: 10, padding: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#7c5cd8", marginBottom: 8 }}>Grant Auth · Step 5</div>
                <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>
                  Provider/inspector endpoint is grant-gated — a separate credential path from owner auth.
                  Returns <code style={{ fontSize: 11, color: "#7c5cd8" }}>aiRisk</code> the platform already computed per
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

          {/* Bento-style grid with light cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            {personas.map((p, i) => (
              <div key={i} style={{
                background: i === 0 ? "var(--teal-dim)" : "var(--surface)",
                border: `1px solid ${i === 0 ? "rgba(23,184,151,.35)" : "var(--border)"}`,
                borderLeft: `3px solid ${i === 0 ? "var(--teal)" : i === 1 ? "#7c5cd8" : "var(--amber)"}`,
                borderRadius: 14, padding: 24,
                display: "flex", flexDirection: "column", gap: 14,
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 26 }}>{p.icon}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.4px",
                    color: i === 0 ? "var(--teal)" : i === 1 ? "#7c5cd8" : "var(--amber)",
                  }}>{p.badge}</span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", margin: 0 }}>{p.role}</h3>
                <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: 5 }}>Challenge</div>
                  <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.65, margin: 0 }}>{p.problem}</p>
                </div>
                <div style={{ background: "var(--teal-dim)", border: "1px solid rgba(23,184,151,.2)", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--teal)", letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: 5 }}>Solution</div>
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
      <section id="the-pipeline" className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", scrollMarginTop: "var(--nav-h)" }}>
        <div className="section-inner">
          <div className="section-eyebrow">The Pipeline</div>
          <h2 className="section-title">Six real endpoints. Fully chained.</h2>
          <p className="section-sub">
            Steps 1–4 use owner-auth and are a complete demoable product on their own.
            Step 5 needs a provider grant — a separate credential path.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {pipelineSteps.map(step => (
              <div key={step.num} style={{
                background: "var(--bg)",
                border: "1px solid var(--border)",
                borderLeft: `4px solid ${step.isStretch ? "var(--dimmed)" : step.isGrantGated ? "#7c5cd8" : "var(--teal)"}`,
                borderRadius: 12, padding: "20px 24px",
                opacity: step.isStretch ? 0.65 : 1,
              }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: "var(--muted)", minWidth: 36, paddingTop: 2 }}>{step.num}</span>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                      <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>{step.title}</h3>
                      {step.isGrantGated && !step.isStretch && <span style={{ fontSize: 11, fontWeight: 600, color: "#7c5cd8" }}>GRANT-GATED</span>}
                      {step.isStretch && <span style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)" }}>STRETCH</span>}
                    </div>
                    <code style={{ display: "block", fontSize: 12, color: "var(--teal)", background: "var(--teal-dim)", borderRadius: 6, padding: "5px 9px", marginBottom: 8, fontFamily: "monospace" }}>{step.endpoint}</code>
                    <span style={{ fontSize: 11, fontWeight: 600, marginBottom: 8, display: "inline-block", color: step.isGrantGated ? "#7c5cd8" : "var(--muted)" }}>{step.auth}</span>
                    <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>{step.body}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          SECTION 5 — Platform Footprint: Built Directly on Ontomorph
      ════════════════════════════════════════════════════════════════════ */}
      <section className="section">
        <div className="section-inner">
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
          CTA BAND — full-width dark, headline left + button right (reference pattern)
      ════════════════════════════════════════════════════════════════════ */}
      <section style={{ background: "var(--teal)", padding: "56px 40px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 24 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "rgba(0,0,0,.5)", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: 10 }}>Ready to run the pipeline?</div>
            <h2 style={{ fontSize: "clamp(24px,3vw,38px)", fontWeight: 800, color: "#fff", letterSpacing: "-0.03em", margin: 0, lineHeight: 1.15 }}>
              Create a twin, score NEWS2,<br />watch the alert-rule fire.
            </h2>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", flexShrink: 0 }}>
            <Link href="/login">
              <button style={{ background: "#0a0a0a", color: "#fff", border: "none", borderRadius: 999, padding: "14px 32px", fontSize: 15, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                Sign in to get started →
              </button>
            </Link>
            <Link href="/how-it-works">
              <button style={{ background: "rgba(255,255,255,.15)", color: "#fff", border: "1px solid rgba(255,255,255,.3)", borderRadius: 999, padding: "14px 28px", fontSize: 15, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
                Learn more
              </button>
            </Link>
          </div>
        </div>
        <div style={{ marginTop: 20, fontSize: 12, color: "rgba(0,0,0,.4)" }}>
          Powered by Ontomorph Twin Core &amp; CDSS API · Built for Clinical Authenticity
        </div>
      </section>

      {/* Engineering Pillars */}
      <section className="section" style={{ background: "var(--bg)", borderTop: "1px solid var(--border)" }}>
        <div className="section-inner">
          <div className="section-eyebrow">Engineering Principles</div>
          <h2 className="section-title">Built on Three Non-Negotiables</h2>
          <p className="section-sub">Every architectural decision traces back to one question: would a senior clinician trust this alert at 3&nbsp;am?</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            {pillars.map(p => (
              <div key={p.num} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderLeft: "3px solid var(--teal)", borderRadius: 12, padding: 24 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <span style={{ fontSize: 28, fontWeight: 800, color: "var(--teal)", letterSpacing: "-1px", lineHeight: 1, opacity: 0.4 }}>{p.num}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "var(--teal)", letterSpacing: "0.4px" }}>{p.tag}</span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", margin: "0 0 10px" }}>{p.title}</h3>
                <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          ABOUT US — last section before footer
      ════════════════════════════════════════════════════════════════════ */}
      <section id="about-us" className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", scrollMarginTop: "var(--nav-h)" }}>
        <div className="section-inner">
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

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="footer">
        <div>
          <div className="footer-logo">
            <span className="footer-logo-dot" />
            TwinSense
          </div>
          <div className="footer-byline">Sepsis early-warning on the Ontomorph patient-owned digital twin platform. Built for the Ontomorph hackathon.</div>
        </div>
        <div className="footer-links">
          <a href="#how-it-works" className="footer-link">How It Works</a>
          <a href="#who-is-it-for" className="footer-link">Who It Is For</a>
          <a href="#the-pipeline"  className="footer-link">The Pipeline</a>
          <a href="#about-us"      className="footer-link">About Us</a>
          <Link href="/login"      className="footer-link">Sign in</Link>
        </div>
        <div className="footer-bottom">
          <span>© 2025 TwinSense. Built on Ontomorph.</span>
          <span>Powered by Twin Core &amp; CDSS API</span>
        </div>
      </footer>

    </div>
  );
}
