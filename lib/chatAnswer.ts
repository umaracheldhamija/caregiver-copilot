// Mandos in the family chat: answers questions from Dad's own data, with no LLM and no key.
// Each topic is matched by keywords and answered from the same numbers the app shows.
// It never diagnoses: anything medical is framed for Dr. Okafor to review.

import type { BaselineResult, HistoryDay } from "@/lib/baseline";

type Ctx = {
  drift: BaselineResult;
  history: HistoryDay[];
  out: [string, string]; // last night's door exit, "02:10"
  visit: { doctor: string; place: string; when: string; reason: string };
  meds: string[];
  dadCheckIns: string[]; // what Dad said today
  quiz: { correct: boolean } | null;
};

const clock = (c: string) => {
  const [h, m] = c.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

/** Should Mandos answer this message? Questions, or anything that names it. */
export function wantsAnswer(text: string) {
  const q = text.toLowerCase();
  return q.includes("?") || has(q, ["mandos", "copilot", "@ai", "hey ai"]);
}

export function answer(text: string, c: Ctx): string {
  const q = text.toLowerCase();
  const today = c.history[c.history.length - 1];
  const usual = c.history.slice(0, 23);
  const avg = (k: keyof HistoryDay) => usual.reduce((a, d) => a + (d[k] as number), 0) / usual.length;
  const review = `For ${c.visit.doctor} to review.`;

  if (has(q, ["diagnos", "alzheimer", "dementia", "does he have", "is it"]))
    return `I can't diagnose, and neither can the data on its own. What I can say: ${c.drift.headline.toLowerCase()}, and ${c.drift.drivers.map((d) => d.label.toLowerCase()).join(", ")} moved most. That's all in the brief for ${c.visit.doctor}, who can decide which tests make sense.`;

  if (has(q, ["sleep", "slept", "night", "tired", "wake", "bed"]))
    return `Last night he slept ${today.sleepHours} h (his usual is about ${avg("sleepHours").toFixed(1)} h) and was up ${today.wakeUps} times. He left the house at ${clock(c.out[0])} and was back inside by ${clock(c.out[1])}. Heart rate asleep was ${today.sleepHeartRate} bpm, up from about ${Math.round(avg("sleepHeartRate"))}.`;

  if (has(q, ["med", "pill", "dose", "sertraline", "drug", "prescription"]))
    return `He's on ${c.meds.join(" and ")}. ${today.missedDoses ? "This morning's dose wasn't logged." : "Today's doses are logged."} One thing to raise: sertraline plus hydrochlorothiazide can both lower sodium, and his shared labs show 131 (sample data). Low sodium can look like memory trouble and it's reversible. ${review}`;

  if (has(q, ["appointment", "doctor", "okafor", "visit", "when", "neurolog"]))
    return `${c.visit.doctor}, ${c.visit.when}, ${c.visit.place}. Reason: ${c.visit.reason.toLowerCase()}. The brief is ready to share from the Brief tab.`;

  if (has(q, ["test", "blood", "lab", "p-tau", "ptau", "sodium", "apoe", "gene"]))
    return `Tests to consider before the visit: plasma p-tau217, APOE genotype and a basic metabolic panel. The sample p-tau217 is in the intermediate range, and sodium is 131. Readiness is at 70%. ${review}`;

  if (has(q, ["step", "walk", "nap", "heart", "active", "exercise"]))
    return `Today: ${today.steps.toLocaleString("en-US")} steps (usual about ${Math.round(avg("steps")).toLocaleString("en-US")}), ${today.napMinutes} min of naps (usual about ${Math.round(avg("napMinutes"))}), heart rate asleep ${today.sleepHeartRate} bpm.`;

  if (has(q, ["check", "doing", "okay", "ok?", "how is", "how's", "feel", "mood", "said"])) {
    const said = c.dadCheckIns.length ? `He checked in today: “${c.dadCheckIns[0]}”.` : "He hasn't checked in yet today.";
    const quiz = c.quiz ? ` He answered today's question${c.quiz.correct ? " and got it right" : ""}.` : "";
    return `${said}${quiz} Overall: ${c.drift.headline.toLowerCase()}.`;
  }

  if (has(q, ["drift", "normal", "change", "pattern", "worse", "trend", "flag", "why"]))
    return `${c.drift.headline}. ${c.drift.drivers.map((d) => `${d.label} ${d.usual} → ${d.recent}${d.unit ? ` ${d.unit}` : ""}`).join(", ")}. The model learned his normal from his own first weeks, so this is change for him, not compared with anyone else. ${review}`;

  return `I can answer from Dad's data: last night's sleep, his medicines, steps and naps, his check-ins, the drift from his normal, tests, and the ${c.visit.doctor} appointment. Try “How did he sleep?” or “What should we ask the doctor?”`;
}
