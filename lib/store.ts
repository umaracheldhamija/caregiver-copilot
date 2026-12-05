"use client";

import { useSyncExternalStore } from "react";
import type { ResearchResult } from "@/lib/research";

// What Maria does in the app (check-ins, voice notes, items for the doctor).
// Kept in the browser's localStorage so it survives a reload and every tab sees it.
export type SavedNote = { id: string; date: string; by: string; text: string; fromVoice: boolean };
export type Consent = { by: string; at: string }; // who agreed, and when (ISO time)
// What Dad said yes to. Everything starts off: nothing is shared until he opts in.
export type Shares = { door: boolean; sleep: boolean; meds: boolean; location: boolean };
export const NO_SHARES: Shares = { door: false, sleep: false, meds: false, location: false };
export type AppState = {
  setupAt: string | null; // when Dad and Maria finished setup (ISO time); null = show onboarding
  checkedInAt: string | null; // e.g. "7:52 AM"
  notes: SavedNote[];
  forDoctor: string[]; // ids of insights Maria added to the doctor summary
  questions: string[] | null; // the family's edited visit questions (null = the defaults)
  shares: Shares;
  consent: Consent | null; // research use of Dad's data
  research: ResearchResult | null; // the last research-preview result
};

const KEY = "caregiver-copilot:v4";
const EMPTY: AppState = {
  setupAt: null,
  checkedInAt: null,
  notes: [],
  forDoctor: [],
  questions: null,
  shares: NO_SHARES,
  consent: null,
  research: null,
};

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
