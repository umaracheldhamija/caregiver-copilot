// POST /api/tag: turns one caregiver note into a tagged timeline entry using Claude Haiku.
// This runs on the server, so the API key never reaches the browser.
import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { TAGS } from "@/lib/tags";
import { cleanEntry } from "@/lib/cleanEntry";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from .env.local

const SYSTEM = `You turn a caregiver's quick note about their parent, who has Parkinson's disease, into one structured timeline entry.

Rules:
- tags: one or more of exactly these: ${TAGS.join(", ")}. Use "other" only when nothing else fits.
- Use "missed dose" when a medication dose was skipped, forgotten or taken late.
- severity: "mild", "moderate" or "severe" for how much the symptom affected the day, or null if the note is not about a symptom.
- medication: the medication's name and whether it was taken, or null if no dose is mentioned. If a dose is mentioned without a name, use "unspecified".
- summary_line: a plain, factual line under 12 words.
Only use facts that are in the note.`;

// The "form" Haiku must fill in. The API guarantees the reply matches this shape.
const SCHEMA = {
  type: "object",
  properties: {
    tags: { type: "array", items: { type: "string", enum: [...TAGS] } },
    severity: {
      anyOf: [{ type: "string", enum: ["mild", "moderate", "severe"] }, { type: "null" }],
    },
    medication: {
      anyOf: [
        {
          type: "object",
          properties: { name: { type: "string" }, taken: { type: "boolean" } },
          required: ["name", "taken"],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },
    summary_line: { type: "string" },
  },
  required: ["tags", "severity", "medication", "summary_line"],
  additionalProperties: false,
};

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "The Anthropic key is missing. Add ANTHROPIC_API_KEY to .env.local." },
      { status: 500 },
    );
  }

  const { transcript } = await request.json();
  if (typeof transcript !== "string" || !transcript.trim()) {
    return NextResponse.json({ error: "The note is empty." }, { status: 400 });
  }

  try {
    const response = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 4096,
      system: SYSTEM,
      messages: [{ role: "user", content: transcript.trim() }],
      output_config: {
        effort: "low", // a short note doesn't need deep thinking; this keeps it fast
        format: { type: "json_schema", schema: SCHEMA },
      },
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "Claude declined to tag this note." }, { status: 422 });
    }

    const textBlock = response.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "Claude returned no answer." }, { status: 502 });
    }

    const entry = cleanEntry(JSON.parse(textBlock.text), transcript.trim());
    return NextResponse.json(entry);
  } catch (error) {
    console.error("Tagging failed:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Tagging failed: ${message}` }, { status: 502 });
  }
}
