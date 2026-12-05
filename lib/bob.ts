import raw from "@/data/bob.json";

// Bob's demo data. One file, so every screen tells the same story.
export type NightEvent = { type: "bathroom" | "door"; time: string };
export type Night = {
  date: string;
  sleep: [string, string][];
  events: NightEvent[];
  amDose: "taken" | "missed";
};
export type TimedItem = { time: string; text: string; source: string; important?: boolean };

export const bob = raw as typeof raw & { nights: Night[] };

// The night runs from 10 PM to 7 AM: 540 minutes.
export const NIGHT_START_HOUR = 22;
export const NIGHT_MINUTES = 9 * 60;

/** "02:10" -> minutes after 10 PM (250). */
export function minutesIntoNight(clock: string): number {
  const [h, m] = clock.split(":").map(Number);
  const hoursAfterStart = (h - NIGHT_START_HOUR + 24) % 24;
  return hoursAfterStart * 60 + m;
}

/** Where a clock time sits across the night, from 0 to 100 (for CSS left/width). */
export function nightPercent(clock: string): number {
  return (minutesIntoNight(clock) / NIGHT_MINUTES) * 100;
}

/** "2026-12-05" -> { weekday: "Sat", day: 5 }, read as a calendar date (no time zone shift). */
export function dayLabel(isoDate: string) {
  const [y, mo, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d));
  return {
    weekday: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
    day: d,
    long: date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" }),
  };
}

/** Total minutes asleep across a night's sleep segments. */
export function minutesAsleep(night: Night): number {
  return night.sleep.reduce(
    (sum, [start, end]) => sum + (minutesIntoNight(end) - minutesIntoNight(start)),
    0,
  );
}

/** 410 -> "6 h 50 m" */
export function formatDuration(minutes: number): string {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} m`;
}
