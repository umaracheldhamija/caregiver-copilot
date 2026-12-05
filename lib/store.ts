"use client";

import { useSyncExternalStore } from "react";

// What Maria does in the app (check-ins, voice notes, items for the doctor).
// Kept in the browser's localStorage so it survives a reload and every tab sees it.
export type SavedNote = { id: string; date: string; by: string; text: string; fromVoice: boolean };
export type VisitSummary = {
  overview: string;
  questions: string[];
  source: "claude" | "draft"; // "draft" = the built-in text, used when Claude can't be reached
  inputs: string; // which notes and flagged patterns it was written from
};
export type AppState = {
  checkedInAt: string | null; // e.g. "7:52 AM"
  notes: SavedNote[];
  forDoctor: string[]; // ids of insights Maria added to the doctor summary
  summary: VisitSummary | null;
};

const KEY = "caregiver-copilot:v2";
const EMPTY: AppState = { checkedInAt: null, notes: [], forDoctor: [], summary: null };

let state: AppState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved) state = { ...EMPTY, ...JSON.parse(saved) };
  } catch {
    // A broken saved value should never break the app; start fresh.
  }
}

export function update(change: (s: AppState) => AppState) {
  load();
  state = change(state);
  window.localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

/** The current state, read outside React (for one-off checks in effects). */
export function getState(): AppState {
  load();
  return state;
}

/** Start over for the next demo run. */
export function resetDemo() {
  update(() => EMPTY);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => EMPTY, // on the server there is no saved state yet
  );
}

/** The current time as "7:52 AM". */
export function clockNow(): string {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
