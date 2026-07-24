import Link from "next/link";

const steps = [
  {
    num: "01",
    title: "Write each vital as an event",
    endpoint: "POST /twins/{id}/events/",
    auth: "Owner-authed",
    body: "Required fields: eventType, occurredAt, title. The clinical value lives in data (e.g. { code: \"HR\", value: 115, unit: \"bpm\" }). Your telemetry simulator writes straight onto the twin, one call per reading.",
  },
  {
    num: "02",
    title: "Score it with the real NEWS2 calculator",
    endpoint: "POST /v1/cdss/calculate-news2",
    auth: "Pure function — no twin read/write",
    body: "Takes seven values: respiratoryRate, oxygenSaturation, supplementalOxygen, temperature, systolicBP, heartRate, consciousness (AVPU). Returns { total, risk, components, escalation, monitoringFrequency }. Stateless by design — you own the wiring between new vitals and this call.",
  },
  {
    num: "03",
    title: "Write the score back onto the twin",
    endpoint: "POST /twins/{id}/events/",
    auth: "Owner-authed",
    body: "Take the total NEWS2 score and write it as its own event (e.g. { code: \"NEWS2_TOTAL\", value: total }). Now the score has a history on the twin, not just a one-off API response — which is what makes step 4 possible.",
  },
  {
    num: "04",
    title: "Set an alert-rule on the score",
    endpoint: "POST /twins/{id}/alert-rules/ + /evaluate",
    auth: "Owner-authed",
    body: "ruleType: absolute_threshold, operator: gte, thresholdValue: 5 (or any single parameter scoring 3). Then POST /alert-rules/evaluate fires it. This is what turns \"we computed a number\" into \"the platform escalated automatically\" — a materially stronger demo claim.",
  },
  {
    num: "05",
    title: "Highlight affected organs via platform risk data",
    endpoint: "GET /provider/twins/{id}/inspector/{fmaCode}/snapshot",
    auth: "Grant-gated · separate auth path",
    body: "Call once per relevant FMA structure code (lungs, kidneys, heart). Returns structureName, biomarkers[], and aiRisk the platform already computed. You render it onto a body diagram — the logic is theirs, not yours.",
  },
  {
    num: "06 ✦",
    title: "What-if simulation (stretch goal)",
    endpoint: "POST /provider/twins/{id}/simulations",
    auth: "Grant-gated",
    body: "bp_trajectory is the most likely to resolve on sandbox. Treat it as a bonus — not a guarantee. Have plain-language projection logic ready as a fallback narration. Do not build your presentation around this succeeding.",
  },
];

export default function ThePipelinePage() {
  return (
    <div className="page fade-in">
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 760 }}>
          <div className="section-eyebrow">The Pipeline</div>
          <h1 className="section-title" style={{ fontSize: 36, lineHeight: 1.25 }}>
            Six real endpoints. Fully chained.
          </h1>
          <p style={{ fontSize: 17, color: "var(--text-2)", lineHeight: 1.8, marginBottom: 12 }}>
            Steps 1–4 use owner-auth. Step 5 needs a provider grant — a different credential type.
            Steps 1–4 alone are a complete, demoable product. Cut step 6 first if time is tight,
            then step 5.
          </p>
          <p style={{ fontSize: 15, color: "var(--muted)", lineHeight: 1.7, marginBottom: 40 }}>
            Every calculation comes from a real platform endpoint, not a frontend if-statement.
            Escalation happens because an alert-rule fired — not because the dashboard checked a number.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-inner">
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {steps.map((step, i) => {
              const isStretch = step.num.includes("✦");
              const isGrantGated = step.auth.toLowerCase().includes("grant");
              return (
                <div
                  key={step.num}
                  style={{
                    background: isStretch ? "var(--surface)" : "var(--bg)",
                    border: `1px solid var(--border)`,
                    borderLeft: `4px solid ${isStretch ? "var(--muted)" : isGrantGated ? "#7c5cd8" : "var(--amber)"}`,
                    borderRadius: 12,
                    padding: "24px 28px",
                    opacity: isStretch ? 0.8 : 1,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                    <span style={{
                      fontFamily: "monospace", fontSize: 13, fontWeight: 700,
                      color: "var(--muted)", minWidth: 36, paddingTop: 2,
                    }}>{step.num}</span>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 6 }}>
                        <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>{step.title}</h3>
                        {isGrantGated && (
                          <span style={{
                            fontSize: 11, fontWeight: 600, padding: "2px 8px",
                            borderRadius: 4, background: "#f3f0ff", color: "#7c5cd8",
                            border: "1px solid #ddd6fe",
                          }}>GRANT-GATED</span>
                        )}
                        {isStretch && (
                          <span style={{
                            fontSize: 11, fontWeight: 600, padding: "2px 8px",
                            borderRadius: 4, background: "var(--surface)", color: "var(--muted)",
                            border: "1px solid var(--border)",
                          }}>STRETCH</span>
                        )}
                      </div>
                      <code style={{
                        display: "block", fontSize: 13, color: "#3b82d4",
                        background: "#f0f6ff", borderRadius: 6, padding: "6px 10px",
                        marginBottom: 10, fontFamily: "monospace",
                      }}>{step.endpoint}</code>
                      <div style={{
                        display: "inline-block", fontSize: 11, fontWeight: 600,
                        padding: "2px 8px", borderRadius: 4, marginBottom: 10,
                        background: isGrantGated ? "#f3f0ff" : "#fdf8ed",
                        color: isGrantGated ? "#7c5cd8" : "#b45309",
                        border: `1px solid ${isGrantGated ? "#ddd6fe" : "#fde68a"}`,
                      }}>{step.auth}</div>
                      <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.7, margin: 0 }}>{step.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Risk callout */}
          <div style={{
            marginTop: 40, background: "#fff8f0", border: "1px solid #fde68a",
            borderLeft: "4px solid #f59e0b", borderRadius: 12, padding: "24px 28px",
          }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>⚑ Execution risk</div>
            <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.75, margin: 0 }}>
              It&apos;s a longer chain than alternatives: write → score → write-again → alert → evaluate →
              separately-authed organ lookup. Every link works on paper (schema-verified), but there are
              more places for something to snag with limited hours left. Steps 1–4 use owner auth while
              step 5 needs a grant — you need both credential types working, not just one.
            </p>
          </div>

          <div style={{ marginTop: 40, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/about-us">
              <button className="btn-dark btn-lg">See why this wins →</button>
            </Link>
            <Link href="/dashboard">
              <button className="btn-outline btn-lg">Open the dashboard</button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
