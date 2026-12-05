"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import NoteSheet from "@/components/NoteSheet";
import { dad, dayLabel } from "@/lib/dad";
import { update, useAppState } from "@/lib/store";

// Dad's home: what day it is, a quick check-in, and one question to keep his mind busy.
// Patterns and Summary stay the same as everyone else's.

const QUESTIONS = [
  { q: "Which city is the Empire State Building in?", options: ["Chicago", "New York", "Boston"], answer: "New York" },
  { q: "How many days are in a week?", options: ["Five", "Seven", "Ten"], answer: "Seven" },
  { q: "Which season comes after winter?", options: ["Spring", "Summer", "Fall"], answer: "Spring" },
];

function partOfDay(h: number) {
  if (h < 5 || h >= 21) return "night";
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

export default function PatientHome() {
  const { notes, circle, quiz } = useAppState();
  const [now, setNow] = useState(() => new Date());
  const [sheet, setSheet] = useState<"record" | "type" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const day = dayLabel(dad.today);
  const part = partOfDay(now.getHours());
  const family = circle.map((p) => p.name);
  const familyText = family.length > 1 ? `${family.slice(0, -1).join(", ")} and ${family[family.length - 1]}` : family[0];
  const checkedIn = notes.some((n) => n.by === "Robert" && n.date === dad.today);
  const question = QUESTIONS[Number(dad.today.slice(-2)) % QUESTIONS.length];
  const answered = quiz?.date === dad.today ? quiz : null;

  function answer(option: string) {
    setPicked(option);
    update((s) => ({ ...s, quiz: { date: dad.today, correct: option === question.answer } }));
  }

  return (
    <div className="patient">
      <section className="patient-when" aria-live="polite">
        <span className="patient-day display">{day.long.split(",")[0]}</span>
        <span className="patient-time display">
          {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
        </span>
        <span className={`patient-part is-${part}`}>It&apos;s {part === "night" ? "night-time" : `the ${part}`}</span>
      </section>

      <section className="patient-card">
        <span className="patient-label">Check-in</span>
        <h1 className="patient-ask display">
          {checkedIn ? "Thanks, Robert. Your family got it." : "How are you doing today, Robert?"}
        </h1>
        <button className="patient-record" onClick={() => setSheet("record")}>
          <span className="patient-mic" aria-hidden />
          {checkedIn ? "Tell them something else" : "Press and talk"}
        </button>
        <button className="patient-type" onClick={() => setSheet("type")}>Type instead</button>
      </section>

      <section className="patient-card">
        <span className="patient-label">Today&apos;s question</span>
        <p className="patient-q display">{question.q}</p>
        <div className="quiz-options">
          {question.options.map((o) => {
            const state = answered ? (o === question.answer ? "is-right" : o === picked ? "is-wrong" : "") : "";
            return (
              <button key={o} className={`quiz-option ${state}`} disabled={!!answered} onClick={() => answer(o)}>
                {o}
              </button>
            );
          })}
        </div>
        {answered && (
          <p className="quiz-result" role="status">
            {answered.correct ? "That’s right. Well done!" : `Good try. It’s ${question.answer}.`} A new question tomorrow.
          </p>
        )}
      </section>

      <Link className="ready-link" href="/readiness">Your health picture <span>70% →</span></Link>

      {sheet && (
        <NoteSheet
          by="Robert"
          typing={sheet === "type"}
          onClose={() => setSheet(null)}
          onSaved={() => setToast(`Sent to ${familyText}`)}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
