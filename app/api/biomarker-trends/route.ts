import { NextRequest, NextResponse } from "next/server";
import { getBiomarkerTrends } from "@/lib/ontomorph";

export async function GET(req: NextRequest) {
  const twinId = req.nextUrl.searchParams.get("twinId");
  const codes = req.nextUrl.searchParams.get("loincCodes"); // comma-separated
  const windowDays = Number(req.nextUrl.searchParams.get("windowDays") ?? "90");

  if (!twinId || !codes) {
    return NextResponse.json({ error: "twinId and loincCodes are required" }, { status: 400 });
  }

  try {
    const result = await getBiomarkerTrends(twinId, codes.split(","), windowDays);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
