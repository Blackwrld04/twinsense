import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { thresholdValue = 5 } = body;
  return NextResponse.json({
    data: {
      id: `rule-${Date.now()}`,
      twinId: body.twinId,
      ruleType: body.ruleType,
      metricCode: body.metricCode,
      operator: body.operator,
      thresholdValue,
      triggered: true,
      evaluatedAt: new Date().toISOString(),
      message: `Alert fired — NEWS2 ≥ ${thresholdValue}. Urgent senior review required.`,
    },
  });
}
