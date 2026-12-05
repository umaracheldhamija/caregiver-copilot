import { minutesIntoNight, NIGHT_START_HOUR, type Night } from "@/lib/dad";
import { analyse } from "@/lib/patterns";

// RESEARCH PREVIEW. The same model as research() in modal/pattern_job.py, in TypeScript,
// used only when Modal can't be reached. Keep the two in step.
// Not FDA cleared. Not a diagnosis.

export type Day = { date: string; steps: number; napMinutes: number; sleepHeartRate: number };
export type Med = { name: string; time: string; source: string };
export type Note = { date: string; by: string; text: string };
export type Factor = {
  id: string;
  title: string;
  detail: string;
  score: number;
  signal: string;
  evidence: string[];
  tryAtHome: string;
  askDoctor: string;
};
export type ResearchResult = {
  model: string;
  disclaimer: string;
  factors: Factor[];
  predictions: { label: string; value: string; basis: string }[];
  engine?: "modal" | "in-app";
};

const MODEL = "night-factors v0.1 (research)";
const DISCLAIMER =
  "Research preview. Not evaluated or cleared by the FDA. Not a diagnosis. Share it with the care team; don’t act on it alone.";
const NIGHT_START = NIGHT_START_HOUR * 60;
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

const r0 = (x: number) => String(Math.floor(x + 0.5)); // round half up, same as the Python job
const r1 = (x: number) => (Math.floor(x * 10 + 0.5) / 10).toFixed(1);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const round2 = (x: number) => Math.round(x * 100) / 100;
const signal = (p: number) => (p >= 0.8 ? "Strong signal" : p >= 0.5 ? "Some signal" : "Weak signal");
const shortDate = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}`;
};
const clip = (text: string, limit = 100) =>
  text.length <= limit ? text : `${text.slice(0, limit).split(" ").slice(0, -1).join(" ")}…`;
const spoken = (c: string, withMeridiem: boolean) => {
  const [h, m] = c.split(":").map(Number);
  const text = `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
  return withMeridiem ? `${text} ${h >= 12 ? "PM" : "AM"}` : text;
};
const hoursAfter = (dose: string, nightMinute: number) => {
  const [h, m] = dose.split(":").map(Number);
  const diff = NIGHT_START + nightMinute - (h * 60 + m);
  return (((diff % 1440) + 1440) % 1440) / 60;
};

export function research(nights: Night[], days: Day[], meds: Med[], notes: Note[]): ResearchResult {
  const pattern = analyse(nights);
  const [recentN, earlierN] = [nights.slice(-4), nights.slice(0, -4)];
  const [recentD, earlierD] = [days.slice(-4), days.slice(0, -4)];
  const band = pattern.band ?? ["01:00", "02:30"];
  const [b0, b1] = band.map(minutesIntoNight);

  const [napsE, napsR] = [mean(earlierD.map((d) => d.napMinutes)), mean(recentD.map((d) => d.napMinutes))];
  const [stepsE, stepsR] = [mean(earlierD.map((d) => d.steps)), mean(recentD.map((d) => d.steps))];
  const stepsDrop = stepsE ? 1 - stepsR / stepsE : 0;
  const times = recentN.flatMap((n) => n.events.map((e) => minutesIntoNight(e.time)));
  const inBand = times.filter((t) => t >= b0 && t < b1).length;
  const [eventsE, eventsR] = [mean(earlierN.map((n) => n.events.length)), mean(recentN.map((n) => n.events.length))];
  const [hrE, hrR] = [mean(earlierD.map((d) => d.sleepHeartRate)), mean(recentD.map((d) => d.sleepHeartRate))];
  const missedAfter = recentN.filter((n) => n.amDose === "missed").length;
  const doorsRecent = recentN.filter((n) => n.events.some((e) => e.type === "door")).length;

  const evening = meds.find((m) => m.time >= "17:00");
  const firstWake = recentN.filter((n) => n.events.length).map((n) => Math.min(...n.events.map((e) => minutesIntoNight(e.time))));
  const gapH = evening && firstWake.length ? hoursAfter(evening.time, mean(firstWake)) : 0;

  const keywords = ["work", "late for", "going to", "confused", "thought it was"];
  const said = notes.filter((n) => keywords.some((k) => n.text.toLowerCase().includes(k)));

  const factors: Factor[] = [];

  let p = sigmoid(-3 + 0.04 * (napsR - napsE) + 4 * stepsDrop + 2 * (times.length ? inBand / times.length : 0));
  factors.push({
    id: "rhythm",
    title: "His body clock may be shifting",
    detail: "Longer naps and less daytime activity can push sleep later and break it up at night. This is common in Alzheimer’s.",
    score: round2(p),
    signal: signal(p),
    evidence: [
      `Daytime naps up from ${r0(napsE)} to ${r0(napsR)} minutes a day (Apple Watch)`,
      `Steps down ${r0(stepsDrop * 100)}% (Apple Watch)`,
      `${inBand} of ${times.length} night events between ${spoken(band[0], false)} and ${spoken(band[1], true)} (Withings, Aqara)`,
    ],
    tryAtHome: "Daylight and a short walk before 3 PM, and keep naps under 30 minutes.",
    askDoctor: "Would a set daily routine or light therapy help his sleep?",
  });

  p = sigmoid(-3.5 + 1.5 * (eventsR - eventsE) + 0.3 * (hrR - hrE));
  factors.push({
    id: "sudden",
    title: "A sudden change worth checking",
    detail:
      "This started over a few days, not slowly. When sleep or confusion changes quickly, doctors often check for an infection, such as a urinary infection.",
    score: round2(p),
    signal: signal(p),
    evidence: [
      `${r1(eventsR)} events a night lately, up from ${r1(eventsE)} (Withings, Aqara)`,
      `Heart rate during sleep up ${r0(hrR - hrE)} beats a minute (Apple Watch)`,
    ],
    tryAtHome: "Write down bathroom trips at night and anything unusual, like a fever or pain.",
    askDoctor: "Should we check for an infection, since this started suddenly?",
  });

  if (evening) {
    p = sigmoid(-1.5 + (gapH >= 3 && gapH <= 6 ? 1 : 0) + 1.5 * (missedAfter / recentN.length));
    factors.push({
      id: "meds",
      title: "Evening medicine timing",
      detail: "Some Alzheimer’s medicines can disturb sleep when they are taken at night.",
      score: round2(p),
      signal: signal(p),
      evidence: [
        `${evening.name} logged at ${spoken(evening.time, true)} each evening (${evening.source})`,
        `Waking starts about ${r0(gapH)} hours later`,
        `Morning dose not logged after ${missedAfter} of the last ${recentN.length} nights`,
      ],
      tryAtHome: "Don’t change the dose or the time on your own.",
      askDoctor: `Could taking ${evening.name.split(" ")[0]} in the morning help his sleep?`,
    });
  }

  p = sigmoid(-1.5 + 2 * Math.min(said.length, 1) + doorsRecent / recentN.length);
  factors.push({
    id: "time",
    title: "Mixing up night and day",
    detail: "Getting up at night for work or an old routine can mean he isn’t sure what time it is.",
    score: round2(p),
    signal: signal(p),
    evidence: [
      ...said.slice(0, 1).map((n) => `${n.by}’s note, ${shortDate(n.date)}: “${clip(n.text)}”`),
      `Front door opened on ${doorsRecent} of the last ${recentN.length} nights (Aqara)`,
    ],
    tryAtHome: "A night light, and a sign on the inside of the door: “It’s night-time. Go back to bed.”",
    askDoctor: "What should we do on nights he tries to go out?",
  });

  factors.sort((a, b) => b.score - a.score);

  const exits = nights.filter((n) => n.events.some((e) => e.type === "door")).length;
  const up = nights.filter((n) => n.events.length).length;
  const inTen = (k: number) => Math.round(((k + 1) / (nights.length + 2)) * 10);

  return {
    model: MODEL,
    disclaimer: DISCLAIMER,
    factors,
    predictions: [
      { label: "Front door opens tonight", value: `About ${inTen(exits)} in 10`, basis: `${exits} of the last ${nights.length} nights` },
      { label: "Up at least once tonight", value: `About ${inTen(up)} in 10`, basis: `${up} of the last ${nights.length} nights` },
    ],
  };
}
