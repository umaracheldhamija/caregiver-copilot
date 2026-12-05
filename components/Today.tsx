"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import NightDial from "@/components/NightDial";
import NoteSheet from "@/components/NoteSheet";
import PatientHome from "@/components/PatientHome";
import { dad, dayLabel, type Night } from "@/lib/dad";
import { clockNow, update, useAppState } from "@/lib/store";

// Today answers one question: did anything happen last night that needs me?
export default function Today() {
  const { view } = useAppState();
  return view === "patient" ? <PatientHome /> : <CaregiverToday />;
}

function CaregiverToday() {
  const { checkedInAt, shares, circle, devices } = useAppState();
  const router = useRouter();
  const openPrivacy = () => router.push("/privacy");
  const [showDetails, setShowDetails] = useState(false);
  const [showRoutine, setShowRoutine] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const lastNight = dad.nights[dad.nights.length - 1] as Night;
  // Location wording only appears if Dad opted in to it.
  const timeline = dad.lastNight.timeline.map((t) =>
    shares.location && "withLocation" in t && t.withLocation ? { ...t, text: t.withLocation } : t,
  );
  const facts = shares.location ? dad.lastNight.factsWithLocation : dad.lastNight.facts;
  const handled = checkedInAt !== null;
  const others = circle.slice(1).map((p) => p.name);
  const othersText = others.length ? `${others.slice(0, -1).join(", ")}${others.length > 1 ? " and " : ""}${others[others.length - 1]}` : "";

  // A short confirmation that disappears on its own.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div className="today">
      <header className="today-header">
        <span className="eyebrow">{dayLabel(dad.today).long}</span>
        <button className="circle" aria-label="Privacy and data" onClick={openPrivacy}>
          {circle.map((p, i) => (
            <span key={p.name + i} className={`avatar ${i === 0 ? "me" : ""}`} title={`${p.name} · ${p.role}`}>
              {p.name[0]}
            </span>
          ))}
        </button>
      </header>

      <section className="greeting">
        <h1 className="display">Good morning, Maria.</h1>
        <p>
          {!shares.door
            ? "Dad's choices are set. Nothing urgent to share."
            : handled
              ? "You're caught up. Dad is home and safe."
              : "One thing from last night needs you."}
        </p>
      </section>

      {!shares.door ? (
        <article className="research is-locked">
          <div className="insight-head">
            <span className="insight-eyebrow">Night alerts are off</span>
            <span className="research-lock" aria-hidden />
          </div>
          <p className="research-lede">Dad hasn&apos;t said yes to sharing when he leaves home at night.</p>
          <button className="paper-link" onClick={openPrivacy}>See what Dad shares</button>
        </article>
      ) : (
      <article className={`night-card ${handled ? "is-handled" : ""}`}>
        <div className="card-top">
          <span className={`flag ${handled ? "flag-done" : "flag-needs"}`}>
            <span className="flag-dot" aria-hidden />
            {handled ? `Checked in · ${checkedInAt}` : "Last night · needs you"}
          </span>
          <span className="card-range">10 PM – 7 AM</span>
        </div>

        <NightDial
          night={lastNight}
          out={dad.lastNight.out as [string, string]}
          outLabel={dad.lastNight.outLabel}
          sleepLine={dad.lastNight.sleepLine}
          timeline={timeline}
          muted={handled}
        />

        <h2 className="night-headline display">{dad.lastNight.headline}</h2>
        <p className="night-facts">{facts}</p>

        {showDetails && (
          <ol className="night-timeline">
            {timeline.map((item) => (
              <li key={item.time} className={item.important ? "important" : ""}>
                <span className="tl-time">{item.time}</span>
                <span className="tl-text">{item.text}</span>
                <span className="tl-source">{item.source}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="actions">
          {handled ? (
            <button
              className="btn done"
              title="Tap to undo"
              aria-label="Checked in. Tap to undo."
              onClick={() => update((s) => ({ ...s, checkedInAt: null }))}
            >
              <span className="check" aria-hidden>✓</span> Checked in
            </button>
          ) : (
            <button className="btn needs" onClick={() => update((s) => ({ ...s, checkedInAt: clockNow() }))}>
              I&apos;ve checked in
            </button>
          )}
          <button className="btn quiet" aria-expanded={showDetails} onClick={() => setShowDetails((v) => !v)}>
            {showDetails ? "Less" : "Details"}
          </button>
          <button className="btn quiet" onClick={() => setNoteOpen(true)}>
            Note
          </button>
        </div>

        <p className="seen-by">
          <span className="mini-circle" aria-hidden>
            {others.map((n) => (
              <span key={n} className="avatar mini">{n[0]}</span>
            ))}
          </span>
          {!others.length
            ? "Only you can see this. Add family in Privacy & data."
            : handled
              ? `${othersText} can see you checked in.`
              : `${othersText} will see this.`}
        </p>
      </article>
      )}

      <section className="status-strip" aria-label="Right now">
        {dad.status.map((s) => {
          const hidden =
            (s.label === "Meds" && !shares.meds) || (s.label === "Sleep" && !shares.sleep) || (s.label === "Safety" && !shares.door);
          return hidden ? (
            <button key={s.label} className="status-cell is-private" onClick={openPrivacy}>
              <span className="status-label">{s.label}</span>
              <span className="status-value display">Private</span>
              <span className="status-sub">Dad&apos;s choice</span>
            </button>
          ) : (
            <div key={s.label} className="status-cell">
              <span className="status-label">{s.label}</span>
              <span className="status-value display">{s.label === "Devices" ? `${devices.length} linked` : s.value}</span>
              <span className={`status-sub ${"warn" in s && s.warn && devices.includes("apple-health") ? "warn" : ""}`}>
                {s.label === "Devices" && !devices.includes("apple-health") ? "Add in Privacy" : s.sub}
              </span>
            </div>
          );
        })}
      </section>

      <section className={`routine ${showRoutine ? "open" : ""}`}>
        <button className="routine-toggle" aria-expanded={showRoutine} onClick={() => setShowRoutine((v) => !v)}>
          <span className="routine-text">
            <span className="routine-title">Everything else is normal</span>
            <span className="routine-sub">{dad.routine.length} routine events folded away</span>
          </span>
          <span className="routine-ticks" aria-hidden>
            {dad.routine.map((r) => (
              <span key={r.time} />
            ))}
          </span>
          <span className="chevron" aria-hidden />
        </button>
        {showRoutine && (
          <ul className="routine-list">
            {dad.routine.map((r) => (
              <li key={r.time}>
                <span className="tl-time">{r.time}</span>
                <span className="tl-text">{r.text}</span>
                <span className="tl-source">{r.source}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {noteOpen && (
        <NoteSheet onClose={() => setNoteOpen(false)} onSaved={() => setToast("Note saved to Dad's summary")} />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
