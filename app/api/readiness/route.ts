import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    data: {
      score: 74,
      band: "good",
      interpretation: "Patient shows good physiological readiness. Vitals are within acceptable ranges. Continue current monitoring protocol.",
      components: {
        cardiovascular: 78,
        respiratory: 82,
        metabolic: 69,
        neurological: 88,
      },
    },
  });
}
