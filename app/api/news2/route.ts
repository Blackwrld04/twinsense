import { NextRequest, NextResponse } from "next/server";

function scoreNews2(input: {
  respiratoryRate: number;
  oxygenSaturation: number;
  supplementalOxygen: boolean;
  temperature: number;
  systolicBP: number;
  heartRate: number;
  consciousness: string;
}) {
  let total = 0;
  const components: Record<string, number> = {};

  // Respiratory rate
  const rr = input.respiratoryRate;
  const rrScore = rr <= 8 ? 3 : rr <= 11 ? 1 : rr <= 20 ? 0 : rr <= 24 ? 2 : 3;
  components.respiratoryRate = rrScore;
  total += rrScore;

  // SpO2
  const spo2 = input.oxygenSaturation;
  const spo2Score = spo2 <= 91 ? 3 : spo2 <= 93 ? 2 : spo2 <= 95 ? 1 : 0;
  components.oxygenSaturation = spo2Score;
  total += spo2Score;

  // Supplemental O2
  const o2Score = input.supplementalOxygen ? 2 : 0;
  components.supplementalOxygen = o2Score;
  total += o2Score;

  // Temperature
  const temp = input.temperature;
  const tempScore = temp <= 35.0 ? 3 : temp <= 36.0 ? 1 : temp <= 38.0 ? 0 : temp <= 39.0 ? 1 : 2;
  components.temperature = tempScore;
  total += tempScore;

  // Systolic BP
  const sbp = input.systolicBP;
  const sbpScore = sbp <= 90 ? 3 : sbp <= 100 ? 2 : sbp <= 110 ? 1 : sbp <= 219 ? 0 : 3;
  components.systolicBP = sbpScore;
  total += sbpScore;

  // Heart rate
  const hr = input.heartRate;
  const hrScore = hr <= 40 ? 3 : hr <= 50 ? 1 : hr <= 90 ? 0 : hr <= 110 ? 1 : hr <= 130 ? 2 : 3;
  components.heartRate = hrScore;
  total += hrScore;

  // Consciousness (AVPU)
  const avpuScore = input.consciousness === "alert" ? 0 : 3;
  components.consciousness = avpuScore;
  total += avpuScore;

  const hasSingleScore3 = Object.values(components).some(v => v === 3);
  let risk: string;
  let escalation: string;
  let monitoringFrequency: string;

  if (total <= 4 && !hasSingleScore3) {
    risk = "low";
    escalation = "Routine monitoring. Ward-based care appropriate.";
    monitoringFrequency = "Every 12 hours";
  } else if ((total >= 5 && total <= 6) || hasSingleScore3) {
    risk = "medium";
    escalation = "Urgent review by ward doctor. Consider HDU assessment.";
    monitoringFrequency = "Every 1 hour";
  } else {
    risk = "high";
    escalation = "EMERGENCY — Immediate senior review. Consider ICU transfer.";
    monitoringFrequency = "Continuous monitoring";
  }

  return { total, risk, components, escalation, monitoringFrequency };
}

export async function POST(req: NextRequest) {
  try {
    const input = await req.json();
    const result = scoreNews2(input);
    return NextResponse.json({ data: result });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}
