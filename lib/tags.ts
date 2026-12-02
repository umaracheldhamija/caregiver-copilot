// The fixed tag list. This is the single source of truth:
// the tagging prompt, the output checker and the screens all read from here.
// Change a tag here and it changes everywhere.

export const TAGS = [
  "freezing",
  "tremor",
  "fall",
  "missed dose",
  "sleep",
  "confusion",
  "mood",
  "other",
] as const;

export type Tag = (typeof TAGS)[number];

// Anything the model returns that isn't on the list becomes "other".
export function toValidTag(value: string): Tag {
  const cleaned = value.trim().toLowerCase();
  return (TAGS as readonly string[]).includes(cleaned) ? (cleaned as Tag) : "other";
}
