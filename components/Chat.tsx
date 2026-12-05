"use client";

import { useEffect, useRef, useState } from "react";
import { baseline, FLAG_AT, type HistoryDay } from "@/lib/baseline";
import { dad, dayLabel } from "@/lib/dad";
import { update, useAppState } from "@/lib/store";
import { answer, wantsAnswer } from "@/lib/chatAnswer";

// The family thread: everyone's updates in one place, plus posts from the app itself:
// Dad's check-ins, what the AI noticed, and appointment reminders.

type Msg = { key: string; day: string; by: string; text: string; time?: string; app?: boolean };

export default function Chat() {
  const state = useAppState();
  const { view, notes, quiz, checkedInAt, shares, chat } = state;
  const me = view === "patient" ? "Robert" : "Maria";
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const today = dad.today;
  const drift = baseline(dad.history as HistoryDay[], shares, FLAG_AT);
  const [out, back] = dad.lastNight.out;
  const clock = (c: string) => {
    const [h, m] = c.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
  };

  const msgs: Msg[] = [
    ...[...dad.notes].reverse().map((n, i) => ({ key: `n${i}`, day: n.date, by: n.by, text: n.text })),
    { key: "l1", day: "2026-12-03", by: "Lena", text: "Saw Robert out walking on 72nd St around 6 this morning. He seemed fine, just letting you know.", time: "7:40 AM" },
    { key: "m1", day: "2026-12-04", by: "Maria", text: "Thanks Priya. I’ll call his office tomorrow.", time: "6:10 PM" },
    ...(shares.door
      ? [{ key: "a1", day: today, by: "Copilot", app: true, time: "2:30 AM", text: `Last night Dad left the house at ${clock(out)} and was back inside by ${clock(back)}.` }]
      : []),
    ...(drift.streak
      ? [{
          key: "a2", day: today, by: "Copilot", app: true, time: "7:00 AM",
          text: `${drift.headline}. ${drift.drivers.map((d) => `${d.label} ${d.usual} → ${d.recent}${d.unit ? ` ${d.unit}` : ""}`).join(" · ")}. Added to the brief for ${dad.visit.doctor}.`,
        }]
      : []),
    { key: "s1", day: today, by: "Sam", text: "Saw the alert. Want me to go over after work?", time: "8:12 AM" },
    { key: "g1", day: today, by: "Grace", text: "I’m with him 10 to 2 today. I’ll post here after lunch and his noon dose.", time: "8:30 AM" },
    ...(checkedInAt ? [{ key: "a3", day: today, by: "Copilot", app: true, time: checkedInAt, text: `Maria checked in on Dad at ${checkedInAt}.` }] : []),
    ...notes
      .filter((n) => n.by === "Robert" && n.date === today)
      .map((n) => ({ key: `r${n.id}`, day: today, by: "Copilot", app: true, text: `Dad checked in: “${n.text}”` })),
    ...notes
      .filter((n) => n.by !== "Robert" && n.date === today)
      .map((n) => ({ key: `c${n.id}`, day: today, by: n.by, text: n.text })),
    ...(quiz?.date === today
      ? [{ key: "a4", day: today, by: "Copilot", app: true, text: `Dad answered today’s question${quiz.correct ? ", and got it right." : "."}` }]
      : []),
    {
      key: "a5", day: today, by: "Copilot", app: true, time: "9:00 AM",
      text: `Reminder: ${dad.visit.doctor}, ${dayLabel(dad.visit.date).weekday} ${dayLabel(dad.visit.date).long.split(", ")[1]} at 10:30 AM, ${dad.visit.place}. The brief is ready to share.`,
    },
    ...chat.map((m) => ({ key: m.id, day: today, by: m.by, text: m.text, time: m.at, app: m.by === "Copilot" })),
  ];

  msgs.sort((a, b) => a.day.localeCompare(b.day)); // by day; the order within a day is kept

  useEffect(() => {
    const scroller = end.current?.closest(".scroll");
    if (scroller) scroller.scrollTop = scroller.scrollHeight; // newest at the bottom, like any chat
  }, [msgs.length, thinking]);

  function send() {
    const text = draft.trim();
    if (!text) return;
    const at = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    update((s) => ({ ...s, chat: [...s.chat, { id: crypto.randomUUID(), by: me, text, at }] }));
    setDraft("");
    if (!wantsAnswer(text)) return;
    const v = dayLabel(dad.visit.date);
    const reply = answer(text, {
      drift,
      history: dad.history as HistoryDay[],
      out: [out, back],
      visit: { ...dad.visit, when: `${v.weekday} ${v.long.split(", ")[1]} at 10:30 AM` },
      meds: dad.meds.filter((m) => !m.name.startsWith("Morning")).map((m) => m.name).concat("hydrochlorothiazide 25 mg"),
      dadCheckIns: notes.filter((n) => n.by === "Robert" && n.date === today).map((n) => n.text),
      quiz: quiz?.date === today ? quiz : null,
    });
    setThinking(true);
    setTimeout(() => {
      const t = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      update((s) => ({ ...s, chat: [...s.chat, { id: crypto.randomUUID(), by: "Copilot", text: reply, at: t }] }));
      setThinking(false);
    }, 700);
  }

  let lastDay = "";
  return (
    <div className="chat">
      <header className="patterns-header">
        <h1 className="display">Family</h1>
        <span className="chat-people">{state.circle.length + 1} people</span>
      </header>

      <div className="chat-list">
        {msgs.map((m) => {
          const showDay = m.day !== lastDay;
          lastDay = m.day;
          const mine = m.by === me;
          return (
            <div key={m.key}>
              {showDay && <p className="chat-day">{m.day === today ? "Today" : dayLabel(m.day).long.split(", ").slice(0, 2).join(", ")}</p>}
              {m.app ? (
                <div className="chat-app">
                  <span className="chat-app-by">Mandos{m.time ? ` · ${m.time}` : ""}</span>
                  <p>{m.text}</p>
                </div>
              ) : (
                <div className={`chat-msg ${mine ? "is-mine" : ""}`}>
                  {!mine && <span className={`avatar ${m.by === "Robert" ? "dad" : ""}`} aria-hidden>{m.by[0]}</span>}
                  <div className="chat-bubble">
                    {!mine && <span className="chat-by">{m.by === "Robert" ? "Dad" : m.by}</span>}
                    <p>{m.text}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {thinking && <p className="chat-thinking">Mandos is reading Dad&apos;s data…</p>}
        <div ref={end} />
      </div>

      <form
        className="chat-compose"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message the family, or ask Mandos?" aria-label="Message the family" />
        <button className="btn primary-v" disabled={!draft.trim()}>Send</button>
      </form>
    </div>
  );
}
