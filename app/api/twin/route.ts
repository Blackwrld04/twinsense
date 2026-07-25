import { NextRequest, NextResponse } from "next/server";

let twinCounter = 1000;

export async function GET() {
  return NextResponse.json({ data: [] });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const id = `demo-twin-${++twinCounter}`;
  return NextResponse.json({
    data: {
      id,
      displayName: body.displayName ?? "Demo Patient",
      createdAt: new Date().toISOString(),
      personalisationProfile: body.personalisationProfile ?? {},
    },
  });
}
