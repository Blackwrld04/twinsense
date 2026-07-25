import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ data: [] });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  return NextResponse.json({
    data: {
      id: `evt-${Date.now()}`,
      twinId: body.twinId,
      eventType: body.eventType,
      occurredAt: body.occurredAt ?? new Date().toISOString(),
      title: body.title,
      data: body.data ?? {},
    },
  });
}
