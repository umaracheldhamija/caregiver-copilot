import { baseline, FLAG_AT, type HistoryDay } from "@/lib/baseline";
import { dad, dayLabel } from "@/lib/dad";
import type { Shares } from "@/lib/store";

// Everything the doctor summary is built from, in one place, so the screen
// and the shared text can never disagree about the numbers.

const DAY = 86_400_000;

/** Every date in the 30-day window, oldest first, as "YYYY-MM-DD". */
export const monthDays: string[] = (() => {
  const days: string[] = [];
  const end = new Date(`${dad.month.to}T00:00:00Z`).getTime();
  for (let t = new Date(`${dad.month.from}T00:00:00Z`).getTime(); t <= end; t += DAY) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
})();

const twoWeeksAgo = monthDays[monthDays.length - 14];
const brokenRecent = dad.month.brokenDates.filter((d) => d >= twoWeeksAgo).length;
const missed = dad.month.missedDoseDates;
const dosePct = Math.round(((monthDays.length - missed.length) / monthDays.length) * 100);
const short = (iso: string) => dayLabel(iso).long.split(", ")[1]; // "Dec 5"

export const observations = [
  {
    id: "exits",
    value: String(dad.month.exitDates.length),
    label: "night-time exits from home",
    sub: `${dad.month.exitsPrevious30} in the previous 30 days`,
    strip: "exits" as const,
  },
  {
    id: "broken",
    value: String(dad.month.brokenDates.length),
    label: `of ${monthDays.length} nights with broken sleep`,
    sub: `2 or more wake-ups; ${brokenRecent} of them in the last 2 weeks`,
    strip: "broken" as const,
  },
  {
    id: "doses",
    value: `${dosePct}%`,
    label: "of morning doses logged",
    sub: `${missed.length} not logged, ${missed.map(short).join(" and ")}`,
    strip: "doses" as const,
  },
];

/** The observations Dad shares: sleep and medicines can each be private. */
const NEEDS: Record<string, keyof Shares> = { exits: "door", broken: "sleep", doses: "meds" };
export const sharedObservations = (shares: Shares) => observations.filter((o) => shares[NEEDS[o.id]]);

/** "His normal": the drift the baseline model found, as one line for the doctor. */
export const DRIFT_ID = "baseline-drift";
export function driftText(shares: Shares): string | null {
  const r = baseline(dad.history as HistoryDay[], shares, FLAG_AT);
  if (!r.streak) return null;
  const moved = r.drivers.map((d) => `${d.label.toLowerCase()} ${d.usual} → ${d.recent}${d.unit ? ` ${d.unit}` : ""}`);
  return `${r.headline}, compared with his own baseline from ${r.trainedOn.split(" (")[0]}: ${moved.join("; ")}. Flagged for the doctor to evaluate, not a diagnosis.`;
}

/** The text for anything Maria flagged on Patterns, or null if it no longer applies. */
export function flaggedText(id: string, shares: Shares): string | null {
  if (id === DRIFT_ID) return driftText(shares);
  return flaggable[id] ?? null;
}

/** The patterns Maria can flag on the Patterns screen. */
export const flaggable: Record<string, string> = {
  [dad.pattern.id]: dad.pattern.text,
  [dad.month.id]: dad.month.text,
};

export const sourcesLine = "Apple Watch (Apple Health), Withings sleep mat, Aqara door sensor, medication log in Apple Health";

/** The overview, assembled from the numbers above. No AI: every word traces back to a device. */
export function overviewText(shares: Shares): string {
  const { month, person } = dad;
  const first = person.fullName.split(" ")[0];
  const lastExit = month.exitDates[month.exitDates.length - 1];
  const [out, back] = dad.lastNight.out;
  const clock = (c: string) => {
    const [h, m] = c.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
  };
  const prev = month.exitsPrevious30 === 1 ? "once" : `${month.exitsPrevious30} times`;
  const missedAfterBroken = shares.sleep && missed.every((d) => month.brokenDates.includes(d));
  return [
    shares.sleep &&
      `Over the last ${monthDays.length} days, ${first} had ${month.brokenDates.length} broken nights, ${brokenRecent} of them in the last 2 weeks.`,
    shares.door &&
      `The front door sensor recorded him leaving the house at night ${month.exitDates.length} times, up from ${prev} in the 30 days before; the latest was ${short(lastExit)} at ${clock(out)}, and he came back at ${clock(back)}.`,
    shares.meds &&
      `${missed.length} morning doses were not logged, on ${missed.map(short).join(" and ")}${missedAfterBroken ? ", both after broken nights" : ""}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

export const defaultQuestions = [
  "Could these changes be early-onset Alzheimer’s, or something else? How do we find out?",
  "Would an FDA-cleared blood test, like pTau217, or a PET scan help?",
  "If it is Alzheimer’s, is he early enough for the newer treatments?",
  "Could his sertraline be affecting his sleep?",
];
