// Where entries come from: the fake seed week, plus new entries saved in this browser.
import seed from "@/data/seed-week.json";
import type { Entry } from "./types";

const STORAGE_KEY = "caregiver-copilot:entries";

function loadSaved(): Entry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Entry[]) : [];
  } catch {
    return [];
  }
}

// All entries, newest first.
export function getAllEntries(): Entry[] {
  const all = [...(seed as unknown as Entry[]), ...loadSaved()];
  return all.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}

// Used from step 2 onward, when a new note is tagged.
export function saveEntry(entry: Entry): void {
  const saved = loadSaved();
  saved.push(entry);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
}

// Groups entries by calendar day for the timeline, e.g. "Thu, Nov 26".
export function groupByDay(entries: Entry[]): { day: string; entries: Entry[] }[] {
  const groups: { day: string; entries: Entry[] }[] = [];
  for (const entry of entries) {
    const day = new Date(entry.timestamp).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.entries.push(entry);
    else groups.push({ day, entries: [entry] });
  }
  return groups;
}
