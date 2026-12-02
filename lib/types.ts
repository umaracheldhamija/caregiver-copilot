import type { Tag } from "./tags";

// The shape of one timeline entry. Every part of the app agrees on this "contract".
export type Severity = "mild" | "moderate" | "severe";

export type Entry = {
  id: string;
  timestamp: string; // ISO date and time, e.g. "2026-11-26T08:15:00-05:00"
  transcript: string;
  tags: Tag[];
  severity: Severity | null;
  medication: { name: string; taken: boolean } | null;
  summary_line: string;
};
