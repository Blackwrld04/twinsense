import { NextResponse } from "next/server";

/**
 * GET /api/health
 * Tries both auth header styles (Bearer + X-DTP-API-Key) and reports
 * which one succeeds. Open /api/health in your browser to diagnose issues.
 */
export async function GET() {
  const key     = process.env.ONTOMORPH_API_KEY;
  const baseUrl = process.env.ONTOMORPH_BASE_URL ?? "https://api.ontomorph.com";

  if (!key) {
    return NextResponse.json({
      ok: false,
      step: "env",
      error: "ONTOMORPH_API_KEY is not set. Add it to .env.local.",
    }, { status: 500 });
  }

  const attempts: Array<{ label: string; headers: Record<string, string> }> = [
    { label: "Authorization: Bearer", headers: { Authorization: `Bearer ${key}` } },
    { label: "X-DTP-API-Key",         headers: { "X-DTP-API-Key": key } },
  ];

  for (const attempt of attempts) {
    try {
      const res = await fetch(`${baseUrl}/twins/`, {
        method: "GET",
        headers: { Accept: "application/json", ...attempt.headers },
        cache: "no-store",
      });

      const text = await res.text();
      const body = text ? JSON.parse(text) : null;

      if (res.ok) {
        return NextResponse.json({
          ok: true,
          baseUrl,
          authHeader: attempt.label,
          keyPrefix: key.slice(0, 12) + "...",
          httpStatus: res.status,
          twinsResponse: body,
        });
      }

      // If this attempt gave 401/403, try next header style
      if (res.status === 401 || res.status === 403) continue;

      // Any other non-ok: report it
      return NextResponse.json({
        ok: false,
        step: "api_call",
        baseUrl,
        authHeader: attempt.label,
        keyPrefix: key.slice(0, 12) + "...",
        httpStatus: res.status,
        apiError: body,
        hint: `Unexpected ${res.status} from Ontomorph API.`,
      }, { status: 502 });

    } catch (err) {
      return NextResponse.json({
        ok: false,
        step: "network",
        baseUrl,
        keyPrefix: key.slice(0, 12) + "...",
        error: String(err),
        hint: "Network error — check ONTOMORPH_BASE_URL.",
      }, { status: 502 });
    }
  }

  // Both auth styles failed with 401
  return NextResponse.json({
    ok: false,
    step: "auth",
    baseUrl,
    keyPrefix: key.slice(0, 12) + "...",
    triedHeaders: attempts.map(a => a.label),
    error: "Invalid or expired token",
    hint: "Both Authorization: Bearer and X-DTP-API-Key were rejected (401). The API key may be expired. Get a fresh hackathon key and update ONTOMORPH_API_KEY in .env.local, then restart the dev server.",
  }, { status: 401 });
}
