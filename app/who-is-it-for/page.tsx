import Link from "next/link";

const personas = [
  {
    role: "Ward & Bedside Nurses",
    icon: "🩺",
    badge: "Frontline Surveillance",
    problem: "Busy shifts make it difficult to manually notice subtle, multi-vital parameter drift across multiple patients.",
    solution: "Continuously logs vital events into a single digital twin, automatically calculating aggregate NEWS2 deterioration scores without adding administrative burden.",
  },
  {
    role: "Rapid Response & ICU Teams",
    icon: "🚨",
    badge: "Pre-Crisis Escalation",
    problem: "Often notified too late — after a patient has already crossed into severe septic shock or respiratory distress.",
    solution: "Automated engine-level alert rules fire immediate escalation warnings when risk scores breach clinical thresholds (NEWS2 ≥ 5).",
  },
  {
    role: "Clinical Directors & CMOs",
    icon: "🏥",
    badge: "Governance & Outcomes",
    problem: "High hospital mortality rates and expensive, unplanned ICU admissions caused by delayed risk recognition.",
    solution: "Provides a deterministic, audit-ready event timeline backed by validated Royal College of Physicians scoring standards.",
  },
];

const metrics = [
  { num: "7",     label: "Vital parameters",    sub: "Tracked continuously per patient reading" },
  { num: "NEWS2", label: "Clinical standard",    sub: "UK Royal College of Physicians — not an invented score" },
  { num: "≥ 5",  label: "Escalation threshold", sub: "Or any single parameter scoring 3 — urgent review" },
  { num: "0",     label: "Mocked responses",     sub: "Every API call hits the real Ontomorph platform" },
];

export default function WhoIsItForPage() {
  return (
    <div className="page fade-in">

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 760, textAlign: "center", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <span style={{
              fontSize: 11, fontWeight: 700, padding: "3px 12px", borderRadius: 20,
              background: "var(--teal-dim)", color: "var(--teal)",
              border: "1px solid rgba(23,184,151,.3)",
            }}>Target Stakeholders</span>
          </div>
          <h1 className="section-title" style={{ fontSize: 36, lineHeight: 1.2 }}>
            Built for High-Stakes Clinical Environments
          </h1>
          <p className="section-sub" style={{ margin: "0 auto 28px", textAlign: "center" }}>
            From frontline floor nurses to hospital leadership, SepsisTwin.AI bridges the gap between
            raw biometric telemetry and actionable clinical intervention.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/dashboard"><button className="btn-dark btn-lg">See it in action →</button></Link>
            <Link href="/how-it-works"><button className="btn-outline btn-lg">How it works</button></Link>
          </div>
        </div>
      </section>

      {/* ── Persona Cards ─────────────────────────────────────────────────── */}
      <section className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div className="section-inner">
          <div className="section-eyebrow">Stakeholder Breakdown</div>
          <h2 className="section-title">Who benefits, and how</h2>
          <p className="section-sub">Three distinct clinical roles. One continuous surveillance pipeline.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            {personas.map((p, i) => (
              <div key={i} style={{
                background: "var(--bg)", border: "1px solid var(--border)",
                borderRadius: 14, padding: 24,
                display: "flex", flexDirection: "column", gap: 16,
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 28 }}>{p.icon}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 4,
                    background: "var(--teal-dim)", color: "var(--teal)",
                    border: "1px solid rgba(23,184,151,.3)", letterSpacing: "0.4px",
                  }}>{p.badge}</span>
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
        </div>
      </section>

      {/* ── Impact Metrics ────────────────────────────────────────────────── */}
      <section className="section">
        <div className="section-inner">
          <div className="section-eyebrow">Clinical Value &amp; Impact</div>
          <h2 className="section-title">Why continuous twin tracking matters</h2>
          <p className="section-sub">
            Every number maps directly to a platform endpoint or clinical standard — not a marketing claim.
          </p>
          <div className="stats-strip" style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 14, padding: "28px 40px" }}>
            {metrics.map(m => (
              <div className="stat-item" key={m.label}>
                <div className="stat-num">{m.num}</div>
                <div className="stat-label" style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginTop: 4 }}>{m.label}</div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3, maxWidth: 130, lineHeight: 1.4 }}>{m.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)" }}>
        <div className="section-inner" style={{ maxWidth: 760, textAlign: "center" }}>
          <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.7, marginBottom: 16 }}>
            Powered by Ontomorph Twin Core &amp; CDSS API · Built for Speed &amp; Clinical Authenticity
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/dashboard"><button className="btn-dark btn-lg">Open the dashboard →</button></Link>
            <Link href="/about-us"><button className="btn-outline btn-lg">About Us</button></Link>
          </div>
        </div>
      </section>

    </div>
  );
}
