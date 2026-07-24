import { NextRequest, NextResponse } from "next/server";
import { calculateNews2, News2Input } from "@/lib/ontomorph";

export async function POST(req: NextRequest) {
  try {
    const input: News2Input = await req.json();
    const result = await calculateNews2(input);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
