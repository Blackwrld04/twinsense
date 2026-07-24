import { NextRequest, NextResponse } from "next/server";
import { createTwin, listTwins } from "@/lib/ontomorph";

export async function GET() {
  try {
    const result = await listTwins();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { displayName, personalisationProfile } = body;
    const result = await createTwin(displayName, personalisationProfile);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
