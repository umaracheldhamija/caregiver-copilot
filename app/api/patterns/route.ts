// GET /api/patterns: asks the Modal pattern job about Dad's last 7 nights.
// If Modal isn't set up or doesn't answer in time, the same logic runs here instead.
import { NextResponse } from "next/server";
import { dad, type Night } from "@/lib/dad";
import { callModal } from "@/lib/modal";
import { analyse, type PatternResult } from "@/lib/patterns";

export async function GET() {
  const nights = dad.nights as Night[];
  const started = Date.now();
  const fromModal = await callModal<PatternResult>("/pattern", { nights });
  const result = fromModal ?? analyse(nights);
  return NextResponse.json({ ...result, engine: fromModal ? "modal" : "in-app", ms: Date.now() - started });
}
