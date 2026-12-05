"use client";

import { useEffect, useState } from "react";
import NoteSheet from "@/components/NoteSheet";
import { dad, dayLabel } from "@/lib/dad";
import { update, useAppState } from "@/lib/store";

// Dad's home screen: as simple as it gets. What day and time it is, and one big button
// to tell his family something. Patterns and Summary stay the same as everyone else's.

function partOfDay(h: number) {
  if (h < 5 || h >= 21) return "night";
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

export default function PatientHome() {
  const { notes, circle } = useAppState();
  const [now, setNow] = useState(() => new Date());
  const [sheet, setSheet] = useState<"record" | "type" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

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
  const fullDate = new Date(`${dad.today}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  const family = circle.map((p) => p.name);
  const familyText = family.length > 1 ? `${family.slice(0, -1).join(", ")} and ${family[family.length - 1]}` : family[0];
  const part = partOfDay(now.getHours());
  const mine = notes.filter((n) => n.by === "Robert").slice(0, 3);

  return (
    <div className="patient">
      <section className="patient-when" aria-live="polite">
        <span className="patient-day display">{day.long.split(",")[0]}</span>
        <span className="patient-date">{fullDate}</span>
        <span className="patient-time display">
          {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
        </span>
        <span className={`patient-part is-${part}`}>It&apos;s {part === "night" ? "night-time" : `the ${part}`}</span>
      </section>

      <h1 className="patient-hello display">{part === "night" ? "Hello" : `Good ${part}`}, Robert.</h1>

      <button className="patient-record" onClick={() => setSheet("record")}>
        <span className="patient-mic" aria-hidden />
        Tell my family something
      </button>
      <button className="patient-type" onClick={() => setSheet("type")}>Type instead</button>

      {mine.length > 0 && (
        <section className="patient-sent">
          <span className="paper-label">Sent to your family</span>
          {mine.map((n) => (
            <p key={n.id}>{n.text}</p>
          ))}
        </section>
      )}

      <button className="paper-link quiet patient-switch" onClick={() => update((s) => ({ ...s, view: "caregiver" }))}>
        Switch to Maria&apos;s view (demo)
      </button>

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
