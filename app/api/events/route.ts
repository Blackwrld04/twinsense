import { NextRequest, NextResponse } from "next/server";
import { createEvent, listEvents } from "@/lib/ontomorph";

export async function GET(req: NextRequest) {
  const twinId = req.nextUrl.searchParams.get("twinId");
  if (!twinId) return NextResponse.json({ error: "twinId query param required" }, { status: 400 });
  try {
    const result = await listEvents(twinId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { twinId, ...event } = await req.json();
    if (!twinId) return NextResponse.json({ error: "twinId required" }, { status: 400 });
    const result = await createEvent(twinId, event);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
