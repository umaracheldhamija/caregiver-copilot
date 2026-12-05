"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { baseline, FLAG_AT, type HistoryDay } from "@/lib/baseline";
import { dad, dayLabel } from "@/lib/dad";
import { useAppState, type AppState } from "@/lib/store";
import { sharedObservations, sourcesLine } from "@/lib/visit";

// The clinician brief: everything the devices and the family gathered, boiled down to
// what changed. One page Dr. Okafor can read in 30 seconds.

const short = (iso: string) => dayLabel(iso).long.split(", ")[1]; // "Dec 5"

export default function Summary() {
  const state = useAppState();
  const { shares, notes } = state;
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const drift = baseline(dad.history as HistoryDay[], shares, FLAG_AT);
  const stats = sharedObservations(shares);
  const noteCount = notes.length + dad.notes.length;
  const visit = dayLabel(dad.visit.date);

  async function share() {
    const text = shareText(state);
    const title = `${dad.person.fullName}: brief for ${dad.visit.doctor}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setToast("Copied. Paste it into the Lenox Hill patient portal.");
    } catch {
      // Closing the share sheet is not an error worth showing.
    }
  }

  return (
    <div className="summary">
      <header className="summary-head">
        <span className="eyebrow">
          For {dad.visit.doctor} · {visit.weekday}, {short(dad.visit.date)}
        </span>
        <h1 className="display">Clinician brief</h1>
      </header>

      <article className="paper">
        <dl className="paper-meta">
          <dt>Patient</dt>
          <dd>{dad.person.fullName}, {dad.person.age}</dd>
          <dt>From</dt>
          <dd>30 days · {dad.devices.length} devices · {noteCount} family notes</dd>
        </dl>

        <hr />
        <span className="paper-label">What changed</span>
        <p className="brief-headline display">{drift.streak ? `${drift.headline}.` : "Within his normal."}</p>
        {drift.streak > 0 && (
          <ul className="drivers">
            {drift.drivers.map((d) => (
              <li key={d.id}>
                <span className="driver-name">{d.label}</span>
                <span className="driver-move">
                  <span className="driver-usual">{d.usual}</span>
                  {d.direction === "up" ? " ↑ " : " ↓ "}
                  <strong>{d.recent}</strong>
                  {d.unit && <span className="driver-unit"> {d.unit}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}

        {stats.length > 0 && (
          <div className="brief-stats">
            {stats.map((o) => (
              <div key={o.id}>
                <span className="display">{o.value}</span>
                <span>{o.label}</span>
              </div>
            ))}
          </div>
        )}

        <p className="paper-note">Flags change from his own normal for you to evaluate. Not a diagnosis.</p>
      </article>
      <Link className="ready-link" href="/readiness">Readiness, labs and drug considerations <span>70% →</span></Link>

      <div className="summary-actions">
        <button className="btn primary-v share" onClick={share}>
          Share with {dad.visit.doctor}
        </button>
        <button className="btn pdf" onClick={() => window.print()}>
          PDF
        </button>
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

/* What goes in the message to the doctor */
function shareText(s: AppState) {
  const drift = baseline(dad.history as HistoryDay[], s.shares, FLAG_AT);
  return [
    `${dad.person.fullName}, ${dad.person.age}: brief for ${dad.visit.doctor}, visit on ${short(dad.visit.date)}.`,
    `From 30 days of home devices (${sourcesLine}) and family notes.`,
    "",
    drift.streak ? `${drift.headline}:` : "Within his normal.",
    ...drift.drivers.map((d) => `• ${d.label}: ${d.usual} → ${d.recent}${d.unit ? ` ${d.unit}` : ""}`),
    "",
    ...sharedObservations(s.shares).map((o) => `• ${o.value} ${o.label}`),
    "",
    "Flags change from his own normal for the doctor to evaluate. Not a diagnosis.",
  ].join("\n");
}
