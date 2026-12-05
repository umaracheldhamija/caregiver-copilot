// GET /api/patterns: asks the Modal pattern job about Dad's last 7 nights.
// If Modal isn't set up or doesn't answer in time, the same logic runs here instead.
import { NextResponse } from "next/server";
import { dad, type Night } from "@/lib/dad";
import { analyse, type PatternResult } from "@/lib/patterns";

export async function GET() {
  const nights = dad.nights as Night[];
  const url = process.env.MODAL_PATTERN_URL;
  const started = Date.now();

  if (url) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nights }),
        signal: AbortSignal.timeout(8000), // a cold start can take a few seconds
        cache: "no-store",
      });
      if (res.ok) {
        const result = (await res.json()) as PatternResult;
        return NextResponse.json({ ...result, engine: "modal", ms: Date.now() - started });
      }
      console.error("Modal pattern job answered", res.status);
    } catch (error) {
      console.error("Modal pattern job unreachable:", error);
    }
  }

  return NextResponse.json({ ...analyse(nights), engine: "in-app", ms: Date.now() - started });
}
