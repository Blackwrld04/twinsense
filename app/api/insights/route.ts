import { NextResponse } from "next/server";
import { getInsights } from "@/lib/ontomorph";

export async function GET() {
  try {
    const result = await getInsights();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
