import { minutesIntoNight, NIGHT_MINUTES, NIGHT_START_HOUR, type Night } from "@/lib/dad";

// The pattern job's logic in TypeScript. Modal runs the Python version (modal/pattern_job.py);
// this one answers when Modal can't be reached, so the demo always works. Keep the two in step.

export type PatternResult = {
  brokenDates: string[];
  streak: number;
  band: [string, string] | null;
  text: string;
  basis: string;
  engine?: "modal" | "in-app";
  ms?: number;
};

const WINDOW = 90;
const BROKEN_AT = 2;

const clock = (m: number) => {
  const total = (NIGHT_START_HOUR * 60 + m) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};
const spoken = (c: string, withMeridiem: boolean) => {
  const [h, m] = c.split(":").map(Number);
  const text = `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
  return withMeridiem ? `${text} ${h >= 12 ? "PM" : "AM"}` : text;
};

export function analyse(nights: Night[]): PatternResult {
  const isBroken = (n: Night) => n.events.length >= BROKEN_AT;
  const broken = nights.filter(isBroken);

  const streak: Night[] = [];
  for (let i = nights.length - 1; i >= 0 && isBroken(nights[i]); i--) streak.unshift(nights[i]);
  if (!streak.length) {
    return { brokenDates: [], streak: 0, band: null, text: "No broken nights lately.", basis: `Based on ${nights.length} nights` };
  }

  const times = streak.flatMap((n) => n.events.map((e) => minutesIntoNight(e.time)));
  let best = 0;
  let bestCount = -1;
  for (let s = 0; s <= NIGHT_MINUTES - WINDOW; s += 30) {
    const count = times.filter((t) => t >= s && t < s + WINDOW).length;
    if (count > bestCount) [best, bestCount] = [s, count];
  }
  const [start, end] = [clock(best), clock(best + WINDOW)];

  const counts = streak.map((n) => n.events.length);
  const missed = streak.filter((n) => n.amDose === "missed").length;
  const [lo, hi] = [Math.min(...counts), Math.max(...counts)];
  let text =
    `The last ${streak.length} nights were broken, with ${lo === hi ? lo : `${lo} to ${hi}`} door or out-of-bed events each night, ` +
    `most between ${spoken(start, false)} and ${spoken(end, true)}.`;
  if (missed) text += ` The morning dose wasn’t logged after ${missed} of them.`;

  return { brokenDates: broken.map((n) => n.date), streak: streak.length, band: [start, end], text, basis: `Based on ${nights.length} nights` };
}
