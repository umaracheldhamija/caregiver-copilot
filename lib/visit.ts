import { dad, dayLabel } from "@/lib/dad";

// Everything the doctor summary is built from, in one place, so the screen
// and the Claude prompt can never disagree about the numbers.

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

/** The patterns Maria can flag on the Patterns screen. */
export const flaggable: Record<string, string> = {
  [dad.pattern.id]: dad.pattern.text,
  [dad.month.id]: dad.month.text,
};

export const sourcesLine = "Apple Watch (Apple Health), Withings sleep mat, Aqara door sensor, medication log in Apple Health";

/** Plain facts for Claude. Only numbers from the devices, nothing interpreted. */
export function factsForClaude() {
  const p = dad.person;
  return [
    `Patient: ${p.fullName}, ${p.age}, ${p.condition}. ${p.home}.`,
    `Visit: ${dad.visit.doctor}, ${dad.visit.place}, ${dad.visit.date}.`,
    `Period: ${dad.month.from} to ${dad.month.to}. Sources: ${sourcesLine}.`,
    ...observations.map((o) => `- ${o.value} ${o.label} (${o.sub}).`),
    `- Night exits on: ${dad.month.exitDates.join(", ")}.`,
    `- Last night: ${dad.lastNight.headline} ${dad.lastNight.facts}`,
    `- Pattern from the last 7 nights: ${dad.pattern.text}`,
  ].join("\n");
}
