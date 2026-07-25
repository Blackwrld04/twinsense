import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    data: [
      {
        title: "Heart Rate Trend — Stable",
        description: "Heart rate has remained within the 60–90 bpm target range over the past 7 days. No deterioration detected.",
        severity: "low",
      },
      {
        title: "SpO₂ Borderline",
        description: "Oxygen saturation has dipped to 94% on two occasions. Monitor closely — supplemental O₂ may be warranted if trend continues.",
        severity: "medium",
      },
      {
        title: "Blood Pressure Within Range",
        description: "Systolic BP readings are stable between 110–130 mmHg. No hypertensive episodes in the past 48 hours.",
        severity: "low",
      },
      {
        title: "Temperature Normal",
        description: "Core temperature consistently 36.6–37.2°C. No fever or hypothermia detected.",
        severity: "low",
      },
    ],
  });
}
