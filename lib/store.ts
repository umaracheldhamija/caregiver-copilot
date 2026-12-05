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
export type Caregiver = { name: string; role: string; contact: string; isProxy?: boolean };
export type Trial = { factorId: string; title: string; startedAt: string }; // a care change the family is trying
export type AppState = {
  setupAt: string | null; // when setup finished (ISO time); null = show onboarding
  role: "caregiver" | "patient" | null; // who set up this phone
  view: "caregiver" | "patient"; // whose home screen is showing (demo switch)
  circle: Caregiver[]; // the people caring for Dad, Maria (the proxy) first
  devices: string[]; // ids of connected devices, from lib/catalog.ts
  ehr: string | null; // id of the connected hospital record, or null (opt-in)
  dadConsentAt: string | null; // when Dad answered the sharing request himself
  improveModel: boolean; // opt-in: anonymized data helps train the "what works at home" model
  registries: boolean; // opt-in: share with research registries if his doctor enrolls him
  trials: Trial[];
  checkedInAt: string | null; // e.g. "7:52 AM"
  notes: SavedNote[];
  forDoctor: string[]; // ids of insights Maria added to the doctor summary
  questions: string[] | null; // the family's edited visit questions (null = the defaults)
  shares: Shares;
  consent: Consent | null; // research use of Dad's data
  research: ResearchResult | null; // the last research-preview result
  quiz: { date: string; correct: boolean } | null; // Dad's answer to today's question
  chat: { id: string; by: string; text: string; at: string }[]; // family messages sent in this demo
};

const KEY = "caregiver-copilot:v7"; // bumped so every browser starts on onboarding again
export const MARIA: Caregiver = { name: "Maria", role: "Daughter", contact: "", isProxy: true };
// Dad's whole care circle in the demo: his children, his home aide and a neighbor.
const DEMO_CIRCLE: Caregiver[] = [
  MARIA,
  { name: "Sam", role: "Son", contact: "" },
  { name: "David", role: "Son", contact: "" },
  { name: "Priya", role: "Daughter", contact: "" },
  { name: "Grace", role: "Home aide", contact: "" },
  { name: "Lena", role: "Neighbor", contact: "" },
];
const EMPTY: AppState = {
  setupAt: null,
  role: null,
  view: "caregiver",
  circle: [MARIA],
  devices: [],
  ehr: null,
  dadConsentAt: null,
  improveModel: false,
  registries: false,
  trials: [],
  checkedInAt: null,
  notes: [],
  forDoctor: [],
  questions: null,
  shares: NO_SHARES,
  consent: null,
  research: null,
  quiz: null,
  chat: [],
};

let state: AppState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = window.localStorage.getItem(KEY);
    state = saved ? { ...EMPTY, ...JSON.parse(saved) } : fresh(); // a first visit starts on onboarding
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

/** A first visit: onboarding, with Dad's care circle already filled in (like his profile). */
function fresh(): AppState {
  return { ...EMPTY, circle: DEMO_CIRCLE };
}

/** Skip onboarding: Dad's family, already set up. */
export function resetDemo() {
  update(() => demoState());
}

/** Wipe everything and show onboarding from the first screen. */
export function startSetup() {
  update(() => fresh());
}

/** Dad's family, already set up: the stage demo opens here. */
function demoState(): AppState {
  const now = new Date().toISOString();
  return {
    ...EMPTY,
    setupAt: now,
    role: "caregiver",
    view: "caregiver",
    circle: DEMO_CIRCLE,
    devices: ["apple-health", "withings-sleep", "aqara-door"],
    ehr: "lenox-hill",
    dadConsentAt: now,
    shares: { door: true, sleep: true, meds: true, location: false },
  };
}

/** Skip onboarding with Dad's family already set up. */
export function demoSetup() {
  update((s) => ({ ...demoState(), notes: s.notes, forDoctor: s.forDoctor }));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// One stable object, so the page the server sends already opens on onboarding.
let server: AppState | null = null;
function serverSnapshot(): AppState {
  return (server ??= fresh());
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    serverSnapshot, // on the server there is no saved state yet: render onboarding
  );
}

/** The current time as "7:52 AM". */
export function clockNow(): string {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
