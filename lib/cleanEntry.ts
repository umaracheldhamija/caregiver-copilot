// The safety net between the AI and the app.
// Even with a strict format, we never trust model output blindly:
// every field is checked here, and anything unexpected gets a safe default.
import { toValidTag, type Tag } from "./tags";
import type { Entry, Severity } from "./types";

const SEVERITIES: Severity[] = ["mild", "moderate", "severe"];

export function cleanEntry(raw: unknown, transcript: string): Entry {
  const r = (raw ?? {}) as Record<string, unknown>;

  // Tags: keep only allowed ones (anything else becomes "other"), no duplicates.
  const rawTags = Array.isArray(r.tags) ? r.tags : [];
  let tags = [...new Set(rawTags.map((t) => toValidTag(String(t))))] as Tag[];
  if (tags.length === 0) tags = ["other"];

  const severity = SEVERITIES.includes(r.severity as Severity) ? (r.severity as Severity) : null;

  const med = r.medication as { name?: unknown; taken?: unknown } | null;
  const medication =
    med && typeof med.name === "string" && typeof med.taken === "boolean"
      ? { name: med.name, taken: med.taken }
      : null;

  const summary_line =
    typeof r.summary_line === "string" && r.summary_line.trim()
      ? r.summary_line.trim()
      : transcript.slice(0, 80);

  return {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    transcript,
    tags,
    severity,
    medication,
    summary_line,
  };
}
