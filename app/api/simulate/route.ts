import { NextRequest, NextResponse } from "next/server";
import { runSimulation } from "@/lib/ontomorph";

export async function POST(req: NextRequest) {
  try {
    const { twinId, simulationType, parameters } = await req.json();
    if (!twinId) return NextResponse.json({ error: "twinId required" }, { status: 400 });
    if (!simulationType) return NextResponse.json({ error: "simulationType required" }, { status: 400 });
    const result = await runSimulation(twinId, simulationType, parameters ?? {});
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
