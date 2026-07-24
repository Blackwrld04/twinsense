import Link from "next/link";

const pillars = [
  {
    num: "01",
    tag: "VALIDATED CDSS",
    title: "Deterministic Rules",
    body: "We explicitly use NEWS2 — the Royal College of Physicians' internationally recognised decision standard — rather than unverified machine learning models. Clinicians must understand the exact math behind every alert.",
  },
  {
    num: "02",
    tag: "IMMUTABLE STATE",
    title: "Event-Driven History",
    body: "Every vital log, calculated score, and rule evaluation is stored as a persistent event in the twin's history stream, ensuring an audit-ready clinical record for handovers and compliance.",
  },
  {
    num: "03",
    tag: "ENGINE ALERTING",
    title: "Server-Side Escalation",
    body: "Critical alerts must not depend on client-side browser code. Escalation rules are evaluated directly on the core platform API the second thresholds (NEWS2 ≥ 5) are crossed.",
  },
];

const footprint = [
  { label: "Twin Core",     detail: "Patient-owned digital twin — event timeline, profile, alert-rules" },
  { label: "CDSS Engine",   detail: "POST /v1/cdss/calculate-news2 — stateless, pure NEWS2 function" },
  { label: "LOINC Standards", detail: "All vitals tagged with standardised LOINC codes" },
  { label: "Alert Rules",   detail: "Server-side threshold evaluation — not frontend if-statements" },
  { label: "Provider Inspector", detail: "Grant-gated organ-level aiRisk snapshot per FMA structure" },
];

export default function AboutUsPage() {
  return (
    <div className="page fade-in">

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 760 }}>
          <div className="section-eyebrow">About the Platform</div>
          <h1 className="section-title" style={{ fontSize: 36, lineHeight: 1.2 }}>
            Bridging Clinical Reality &amp; Digital Twin Intelligence
          </h1>
          <p className="section-sub">
            We build deterministic, rule-backed clinical guardrails designed to eliminate silent
            hospital deterioration through continuous biometric stream tracking.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
            <Link href="/dashboard"><button className="btn-dark btn-lg">Open dashboard →</button></Link>
            <Link href="/how-it-works"><button className="btn-outline btn-lg">How it works</button></Link>
          </div>
        </div>
      </section>

      {/* ── Mission Statement ─────────────────────────────────────────────── */}
      <section className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div className="section-inner" style={{ maxWidth: 760 }}>
          <div className="section-eyebrow">Our Mission</div>
          <blockquote style={{
            fontSize: 18, fontWeight: 600, color: "var(--text)", lineHeight: 1.65,
            borderLeft: "4px solid var(--teal)", paddingLeft: 20, margin: "0 0 24px",
          }}>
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

      {/* ── Engineering Pillars ───────────────────────────────────────────── */}
      <section className="section">
        <div className="section-inner">
          <div className="section-eyebrow">Engineering Principles</div>
          <h2 className="section-title">Built on Three Non-Negotiables</h2>
          <p className="section-sub">
            Every architectural decision traces back to one question: would a senior clinician trust this alert at 3&nbsp;am?
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            {pillars.map(p => (
              <div key={p.num} style={{
                background: "var(--bg)", border: "1px solid var(--border)",
                borderRadius: 12, padding: 24,
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <span style={{ fontSize: 28, fontWeight: 800, color: "var(--border-2)", letterSpacing: "-1px", lineHeight: 1 }}>{p.num}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 4,
                    background: "var(--teal-dim)", color: "var(--teal)",
                    border: "1px solid rgba(23,184,151,.3)", letterSpacing: "0.4px",
                  }}>{p.tag}</span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", margin: "0 0 10px" }}>{p.title}</h3>
                <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Platform Footprint ────────────────────────────────────────────── */}
      <section className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div className="section-inner" style={{ maxWidth: 760 }}>
          <div className="section-eyebrow">Platform Footprint</div>
          <h2 className="section-title">Built Directly on Ontomorph</h2>
          <p className="section-sub">
            Built on Twin Core, CDSS algorithms, and LOINC data standards.
            Nothing is mocked. Every endpoint is schema-verified from the published spec.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 0, border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            {footprint.map((f, i) => (
              <div key={f.label} style={{
                display: "flex", alignItems: "flex-start", gap: 16,
                padding: "14px 20px",
                borderBottom: i < footprint.length - 1 ? "1px solid var(--border)" : "none",
                background: i % 2 === 0 ? "var(--bg)" : "var(--surface)",
              }}>
                <span style={{
                  fontSize: 12, fontWeight: 700, color: "var(--teal)",
                  minWidth: 140, paddingTop: 1,
                }}>{f.label}</span>
                <span style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.6 }}>{f.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer CTA ────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 760, textAlign: "center" }}>
          <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.7, marginBottom: 8 }}>
            Powered by Ontomorph Twin Core &amp; CDSS API · Built for Speed &amp; Clinical Authenticity
          </div>
          <Link href="/dashboard">
            <button className="btn-dark btn-lg">Open the dashboard →</button>
          </Link>
        </div>
      </section>

    </div>
  );
}
