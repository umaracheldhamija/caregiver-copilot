// POST /api/baseline: "his normal", the personal baseline model, on Modal.
// Uses only the signals Dad chose to share. Falls back to the same model in the app.
import { NextResponse } from "next/server";
import { baseline, FLAG_AT, type BaselineResult, type HistoryDay } from "@/lib/baseline";
import { dad } from "@/lib/dad";
import { callModal } from "@/lib/modal";
import type { Shares } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const s = body.shares ?? {};
  const shares: Shares = { door: !!s.door, sleep: !!s.sleep, meds: !!s.meds, location: !!s.location };
  const history = dad.history as HistoryDay[];

  const started = Date.now();
  const fromModal = await callModal<BaselineResult>("/baseline", { history, shares, flagAt: FLAG_AT });
  const result = fromModal ?? baseline(history, shares, FLAG_AT);
  return NextResponse.json({ ...result, engine: fromModal ? "modal" : "in-app", ms: Date.now() - started });
}
