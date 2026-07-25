import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("loincCodes") ?? "8867-4";

  const baseValues: Record<string, number> = {
    "8867-4":  80,
    "9279-1":  16,
    "59408-5": 97,
    "8310-5":  37.0,
    "8480-6":  118,
    "29463-7": 72,
  };
  const base = baseValues[code] ?? 80;

  // Deterministic-ish points so the chart always looks good
  const points = Array.from({ length: 10 }, (_, i) => {
    const date = new Date(Date.now() - (9 - i) * 86400000).toISOString().slice(0, 10);
    const wave = Math.sin(i * 0.8) * base * 0.03;
    return { date, value: +(base + wave).toFixed(1) };
  });

  return NextResponse.json({ data: points });
}
