import { NextRequest, NextResponse } from "next/server";

const SIMULATIONS: Record<string, object> = {
  bp_trajectory: {
    currentValue: 132,
    projectedValue: 118,
    riskLevel: "low",
    interpretation: "With continued medication adherence and low-sodium diet, systolic BP is projected to normalise within 8 weeks.",
    trajectory: Array.from({ length: 8 }, (_, i) => ({
      date: `Week ${i + 1}`,
      value: +(132 - i * 2).toFixed(1),
    })),
  },
  weight_bmi: {
    currentValue: 27.4,
    projectedValue: 25.1,
    riskLevel: "low-medium",
    interpretation: "Projected BMI reduction to healthy range with a 500 kcal/day deficit over 12 weeks.",
    trajectory: Array.from({ length: 12 }, (_, i) => ({
      date: `Week ${i + 1}`,
      value: +(27.4 - i * 0.19).toFixed(1),
    })),
  },
  cv_risk: {
    currentValue: 18,
    projectedValue: 11,
    riskLevel: "medium",
    interpretation: "10-year cardiovascular risk reducible from 18% to 11% with statin therapy and lifestyle modification.",
    trajectory: Array.from({ length: 6 }, (_, i) => ({
      date: `Month ${i + 1}`,
      value: +(18 - i * 1.2).toFixed(1),
    })),
  },
  ldl_trajectory: {
    currentValue: 4.2,
    projectedValue: 2.6,
    riskLevel: "medium",
    interpretation: "LDL cholesterol projected to reach target <2.6 mmol/L within 3 months on statin therapy.",
    trajectory: Array.from({ length: 6 }, (_, i) => ({
      date: `Month ${i + 1}`,
      value: +(4.2 - i * 0.27).toFixed(2),
    })),
  },
  hba1c_trajectory: {
    currentValue: 7.8,
    projectedValue: 6.9,
    riskLevel: "medium",
    interpretation: "HbA1c trajectory suggests achievable glycaemic control target within 6 months with current regimen.",
    trajectory: Array.from({ length: 6 }, (_, i) => ({
      date: `Month ${i + 1}`,
      value: +(7.8 - i * 0.15).toFixed(1),
    })),
  },
};

export async function POST(req: NextRequest) {
  const { simulationType } = await req.json();
  const result = SIMULATIONS[simulationType] ?? SIMULATIONS.bp_trajectory;
  return NextResponse.json({ data: result });
}
