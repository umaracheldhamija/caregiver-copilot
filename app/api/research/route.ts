// POST /api/research: the RESEARCH PREVIEW model, on Modal. Runs only with recorded consent.
// Not FDA cleared. Not a diagnosis. Falls back to the same model in the app if Modal is down.
import { NextResponse } from "next/server";
import { dad, type Night } from "@/lib/dad";
import { callModal } from "@/lib/modal";
import { research, type Day, type Med, type Note, type ResearchResult } from "@/lib/research";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const consent = body.consent;
  if (!consent?.by || !consent?.at) {
    return NextResponse.json({ error: "The research model only runs with recorded consent." }, { status: 403 });
  }
  // The family's own notes from this device, plus the notes already in Dad's record.
  const saved: Note[] = Array.isArray(body.notes)
    ? body.notes.slice(0, 20).map((n: Note) => ({ date: String(n.date), by: String(n.by).slice(0, 30), text: String(n.text).slice(0, 600) }))
    : [];
  const input = {
    consent,
    nights: dad.nights as Night[],
    days: dad.days as Day[],
    meds: dad.meds as Med[],
    notes: [...saved, ...(dad.notes as Note[])],
  };

  const fromModal = await callModal<ResearchResult>("/research", input);
  const result = fromModal ?? research(input.nights, input.days, input.meds, input.notes);
  return NextResponse.json({ ...result, engine: fromModal ? "modal" : "in-app" });
}
