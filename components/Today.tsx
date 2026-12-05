"use client";

import Link from "next/link";
import { baseline, FLAG_AT, type HistoryDay } from "@/lib/baseline";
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
  const openPrivacy = () => router.push("/settings");
  // "His normal": the same model as Patterns, run in the app so Today shows it instantly.
  const drift = baseline(dad.history as HistoryDay[], shares, FLAG_AT);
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
        <div className="header-right">
          <span className="circle" aria-label={`Care circle: ${circle.map((p) => p.name).join(", ")}`}>
            {circle.map((p, i) => (
              <span key={p.name + i} className={`avatar ${i === 0 ? "me" : ""}`} title={`${p.name} · ${p.role}`}>
                {p.name[0]}
              </span>
            ))}
          </span>
          <button className="gear" aria-label="Settings" onClick={openPrivacy}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
          </button>
        </div>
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
        <p className="night-facts">
          <span>{facts}</span>
          <button className="facts-toggle" aria-expanded={showDetails} onClick={() => setShowDetails((v) => !v)}>
            {showDetails ? "Less" : "Details"}
          </button>
        </p>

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
          <button className="btn quiet add-note" onClick={() => setNoteOpen(true)}>
            <span className="rec-dot" aria-hidden /> Add a note
          </button>
        </div>

        <p className="seen-by">
          <span className="mini-circle" aria-hidden>
            {others.map((n) => (
              <span key={n} className="avatar mini">{n[0]}</span>
            ))}
          </span>
          {!others.length
            ? "Only you can see this. Add family in Settings."
            : handled
              ? `${othersText} can see you checked in.`
              : `${othersText} will see this.`}
        </p>
      </article>
      )}

      {drift.streak > 0 && (
        <Link className="drift-link" href="/patterns">
          <span className="drift-dot" aria-hidden />
          <span className="drift-text">
            <span className="drift-title">{drift.headline}</span>
            <span className="drift-sub">{drift.drivers.map((d) => d.label).join(" · ")} · See why</span>
          </span>
          <span className="chevron" aria-hidden />
        </Link>
      )}
      <Link className="ready-link" href="/readiness">Dad&apos;s readiness for Dr. Okafor <span>70% →</span></Link>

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
                {s.label === "Devices" && !devices.includes("apple-health") ? "Add in Settings" : s.sub}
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
