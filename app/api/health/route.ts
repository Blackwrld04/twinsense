import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    baseUrl: "demo-mode",
    authHeader: "N/A",
    keyPrefix: "demo...",
    httpStatus: 200,
    demo: true,
  });
}
