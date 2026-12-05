// POST /api/summary: Claude turns Dad's device data and the family's notes into
// a short overview and questions for the neurologist. Runs on the server, so the key stays private.
import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { factsForClaude, flaggable } from "@/lib/visit";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from .env.local

const SYSTEM = `You help a family caregiver prepare for a neurology visit for their father, who has Alzheimer's.
You write for the neurologist, who has about 30 seconds to read it.

Rules:
- overview: 2 to 3 plain sentences. Say what changed, when, and how often. Use only the facts and notes given.
- Describe what was observed. Never diagnose, never suggest a cause as fact, never give medical advice.
- Call the patient by his first name, Robert.
- questions: 2 or 3 short questions the family should ask the doctor, each tied to something in the data or the notes.
- Plain words. No jargon, no exclamation marks.`;

const SCHEMA = {
  type: "object",
  properties: {
    overview: { type: "string" },
    questions: { type: "array", items: { type: "string" } },
  },
  required: ["overview", "questions"],
  additionalProperties: false,
};

type Note = { date: string; by: string; text: string };

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "Add ANTHROPIC_API_KEY to .env.local to write this with Claude." }, { status: 500 });
  }

  const body = await request.json().catch(() => ({}));
  const notes: Note[] = Array.isArray(body.notes) ? body.notes.slice(0, 20) : [];
  const flagged: string[] = Array.isArray(body.flagged) ? body.flagged.filter((id: string) => id in flaggable) : [];

  const prompt = [
    "Device data:",
    factsForClaude(),
    flagged.length ? `\nThe family flagged these patterns as most important:\n${flagged.map((id) => `- ${flaggable[id]}`).join("\n")}` : "",
    notes.length
      ? `\nFamily notes:\n${notes.map((n) => `- ${n.date}, ${String(n.by).slice(0, 30)}: ${String(n.text).slice(0, 600)}`).join("\n")}`
      : "",
  ].join("\n");

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-5-5",
      max_tokens: 2048,
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
      output_config: {
        effort: "low", // a short, factual page; keeps the demo fast
        format: { type: "json_schema", schema: SCHEMA },
      },
    });

    const text = response.content.find((b) => b.type === "text");
    if (response.stop_reason === "refusal" || !text || text.type !== "text") {
      return NextResponse.json({ error: "Claude returned no summary." }, { status: 502 });
    }
    const out = JSON.parse(text.text);
    return NextResponse.json({
      overview: String(out.overview).trim(),
      questions: (out.questions as string[]).map((q) => String(q).trim()).filter(Boolean).slice(0, 3),
    });
  } catch (error) {
    console.error("Summary failed:", error);
    return NextResponse.json({ error: "Claude couldn't be reached." }, { status: 502 });
  }
}
