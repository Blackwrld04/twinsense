import { NextRequest, NextResponse } from "next/server";
import { evaluateAlertRule } from "@/lib/ontomorph";

export async function POST(req: NextRequest) {
  try {
    const { twinId, ...rule } = await req.json();
    if (!twinId) return NextResponse.json({ error: "twinId required" }, { status: 400 });
    const result = await evaluateAlertRule(twinId, rule);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
