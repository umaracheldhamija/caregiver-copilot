// HIS NORMAL: a personal baseline model. The same logic runs on Modal (modal/pattern_job.py,
// "job 3"); this copy runs in the app when Modal can't be reached. Keep them in step.
//
// 1. Features: each day is 7 numbers (sleep, times up, door, heart rate, steps, naps, doses).
// 2. Train:    from his first TRAIN_DAYS days, learn his usual value for each feature (the mean)
//              and how much he normally varies (the standard deviation).
// 3. Score:    for every day, how many "usual variations" away from his normal is each feature?
//              That's a z-score. Combine them into one drift score (root mean square).
// 4. Keep learning: after the first TRAIN_DAYS, each ordinary day is added to what he's learned
//              from, and his normal is re-learned from the last WINDOW of those days. Flagged
//              days are NOT learned from, so a slow decline can't quietly become "his normal".
// 5. Explain:  when he's been over the line for days in a row, report what moved most.
// It flags change for the doctor to evaluate. It doesn't diagnose.

import type { Shares } from "@/lib/store";

// How far from his normal a day must drift to be flagged, in "usual variations".
// His ordinary days score 0.3 to 1.1. His one-off bad night (Nov 24) scores 1.7.
// The last 4 days score 2.8 to 3.7.
// 2.5 sits in the gap: it catches all 4 drift days and leaves the one-off night alone.
export const FLAG_AT = 2.5;

export type HistoryDay = {
  date: string;
  sleepHours: number;
  wakeUps: number;
  doorOpens: number;
  sleepHeartRate: number;
  steps: number;
  napMinutes: number;
  missedDoses: number;
};
type FeatureId = Exclude<keyof HistoryDay, "date">;

export type Driver = { id: string; label: string; unit: string; usual: string; recent: string; direction: "up" | "down"; z: number };
export type BaselineResult = {
  model: string;
  trainedOn: string;
  flagAt: number;
  features: number;
  days: { date: string; score: number; flagged: boolean; training: boolean }[];
  streak: number;
  together: number;
  drivers: Driver[];
  headline: string;
  detail: string;
  disclaimer: string;
  engine?: "modal" | "in-app";
};

const MODEL = "his-normal v0.2 (keeps learning)";
const TRAIN_DAYS = 23;
const WINDOW = 28; // his normal is re-learned from his last 28 ordinary days, so very old habits age out
const CAP = 4; // one wild number can count for at most 4, so it can't drown out the rest
const FEATURES: [FeatureId, string, string, keyof Shares, number, number][] = [
  // id, label, unit, which of Dad's choices it needs, the least he can vary, decimals
  ["sleepHours", "Sleep", "h", "sleep", 0.25, 1],
  ["wakeUps", "Times up at night", "", "sleep", 0.5, 1],
  ["doorOpens", "Door opens at night", "", "door", 0.25, 1],
  ["sleepHeartRate", "Heart rate asleep", "bpm", "sleep", 1, 0],
  ["steps", "Steps", "", "sleep", 150, 0],
  ["napMinutes", "Naps", "min", "sleep", 5, 0],
  ["missedDoses", "Missed doses", "", "meds", 0.25, 1],
];
const DISCLAIMER = "Flags change from his own normal, for the doctor to evaluate. Not a diagnosis. Not FDA cleared.";

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const shortDate = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${Number(d)}`;
};
const r1 = (x: number) => (Math.floor(x * 10 + 0.5) / 10).toFixed(1);
const fmt = (x: number, decimals: number) =>
  decimals === 0 ? Math.floor(x + 0.5).toLocaleString("en-US") : r1(x);
const joinWords = (w: string[]) => (w.length === 1 ? w[0] : `${w.slice(0, -1).join(", ")} and ${w[w.length - 1]}`);

export function baseline(history: HistoryDay[], shares: Shares, flagAt: number): BaselineResult {
  const features = FEATURES.filter((f) => shares[f[3]]);

  // 2. Train: his usual, and how much he usually varies, from the days he's learned from.
  const learn = (seen: HistoryDay[]) => {
    const normal = new Map<FeatureId, [number, number]>();
    for (const [id, , , , floor] of features) {
      const xs = seen.map((d) => d[id]);
      const mu = xs.reduce((a, b) => a + b, 0) / xs.length;
      const sd = Math.sqrt(xs.reduce((a, x) => a + (x - mu) ** 2, 0) / xs.length);
      normal.set(id, [mu, Math.max(sd, floor)]);
    }
    return normal;
  };
  const learned = history.slice(0, TRAIN_DAYS); // the first TRAIN_DAYS are trusted as his normal
  let normal = learn(learned);

  // 3. Score every day, in order. 4. After the first TRAIN_DAYS, learn from each ordinary day.
  const scored = history.map((day, i) => {
    if (i >= TRAIN_DAYS) normal = learn(learned.slice(-WINDOW)); // his normal as of yesterday
    const zs = features.map(([id]) => {
      const [mu, sd] = normal.get(id)!;
      return (day[id] - mu) / sd;
    });
    const capped = zs.map((z) => Math.max(-CAP, Math.min(CAP, z)));
    const score = capped.length ? Math.sqrt(capped.reduce((a, z) => a + z * z, 0) / capped.length) : 0;
    if (i >= TRAIN_DAYS && score < flagAt) learned.push(day); // an ordinary day: learn from it. A flagged day is left out.
    return { date: day.date, score: Math.floor(score * 100 + 0.5) / 100, flagged: score >= flagAt, training: i < TRAIN_DAYS, zs };
  });

  // How many days in a row, up to today, he's been over the line.
  let streak = 0;
  for (let i = scored.length - 1; i >= 0 && scored[i].flagged && !scored[i].training; i--) streak++;

  // 5. Explain: the features that moved most over the streak, against his normal from before it.
  // (Flagged days aren't learned from, so his normal hasn't moved during the streak.)
  normal = learn(learned.slice(-WINDOW));
  let drivers: Driver[] = [];
  if (streak) {
    const window = history.slice(-streak);
    drivers = features.map(([id, label, unit, , , dec]) => {
      const [mu, sd] = normal.get(id)!;
      const recent = window.reduce((a, d) => a + d[id], 0) / streak;
      const z = (recent - mu) / sd;
      return {
        id, label, unit,
        usual: fmt(mu, dec), recent: fmt(recent, dec),
        direction: z > 0 ? "up" : "down",
        z: Math.floor(Math.abs(z) * 10 + 0.5) / 10,
      } as Driver;
    });
    drivers.sort((a, b) => b.z - a.z); // stable, like Python's sort
    const moved = drivers.filter((d) => d.z >= 1).slice(0, 3); // only what really moved
    drivers = moved.length ? moved : drivers.slice(0, 1);
  }

  const today = scored[scored.length - 1];
  const together = today ? today.zs.filter((z) => Math.abs(z) >= 2).length : 0;
  let headline = "Within his normal";
  let detail = "Nothing has drifted far from his usual for long.";
  if (streak) {
    let names = joinWords(drivers.map((d) => d.label.toLowerCase()));
    names = names[0].toUpperCase() + names.slice(1);
    headline = streak > 1 ? `Drifting from his normal for ${streak} days` : "Off his normal today";
    const moved = drivers.length > 1 ? `${names} are shifting together.` : `${names} is well outside his usual.`;
    detail = `${moved} Worth raising with the doctor.`;
  }

  const basis = learned.slice(-WINDOW);
  return {
    model: MODEL,
    trainedOn: `${shortDate(basis[0].date)} – ${shortDate(basis[basis.length - 1].date)} (${basis.length} ordinary days)`,
    flagAt,
    features: features.length,
    days: scored.map(({ zs: _zs, ...d }) => d),
    streak,
    together,
    drivers,
    headline,
    detail,
    disclaimer: DISCLAIMER,
  };
}
