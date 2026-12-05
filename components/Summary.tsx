"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dad, dayLabel } from "@/lib/dad";
import { update, useAppState, type AppState } from "@/lib/store";
import { defaultQuestions, flaggedText, monthDays, overviewText, sharedObservations, sourcesLine } from "@/lib/visit";

// One page Dr. Okafor can read in 30 seconds. Every number and sentence comes
// from the devices; the notes and questions come from the family.

const short = (iso: string) => dayLabel(iso).long.split(", ")[1]; // "Dec 5"

function allNotes(s: AppState) {
  return [...s.notes, ...dad.notes].sort((a, b) => b.date.localeCompare(a.date));
}

export default function Summary() {
  const state = useAppState();
  const { forDoctor, consent, research, shares } = state;
  const questions = state.questions ?? defaultQuestions;
  const notes = allNotes(state);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function share() {
    const text = shareText(state);
    const title = `${dad.person.fullName}: last 30 days, for ${dad.visit.doctor}`;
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

  const visit = dayLabel(dad.visit.date);

  return (
    <div className="summary">
      <header className="summary-head">
        <span className="eyebrow">
          For {dad.visit.doctor} · {visit.weekday}, {short(dad.visit.date)}
        </span>
        <h1 className="display">{dad.person.callName}&apos;s last 30 days</h1>
        <p className="summary-reason">{dad.visit.reason}: what the family and his devices noticed.</p>
      </header>

      <article className="paper">
        <dl className="paper-meta">
          <dt>Patient</dt>
          <dd>{dad.person.fullName}, {dad.person.age}</dd>
          <dt>Period</dt>
          <dd>{short(dad.month.from)} – {short(dad.month.to)}, 2026 ({monthDays.length} days)</dd>
          <dt>Sources</dt>
          <dd>{sourcesLine}</dd>
        </dl>
        <p className="paper-note">Prepared by a family caregiver from home devices and notes. Not a clinical assessment.</p>

        <hr />
        <span className="paper-label">In short</span>
        <p className="paper-overview">{overviewText(shares) || "Dad hasn’t chosen to share any device data yet."}</p>

        <hr />
        <span className="paper-label">Key observations</span>
        {sharedObservations(shares).map((o) => (
          <div key={o.id} className="obs">
            <span className="obs-value display">{o.value}</span>
            <div className="obs-body">
              <span className="obs-label">{o.label}</span>
              <span className="obs-sub">{o.sub}</span>
              <Strip kind={o.strip} />
            </div>
          </div>
        ))}
        <div className="obs-axis">
          <span>{short(dad.month.from)}</span>
          <span>{short(dad.month.to)}</span>
        </div>

        <hr />
        <span className="paper-label">Flagged by the family</span>
        {forDoctor.length ? (
          forDoctor.map((id) => flaggedText(id, shares)).filter(Boolean).map((text) => (
            <p key={text} className="flagged">{text}</p>
          ))
        ) : (
          <p className="paper-empty">
            Nothing flagged yet. <Link href="/patterns">Add a pattern from Patterns</Link>
          </p>
        )}

        {consent && research && (
          <>
            <hr />
            <div className="paper-label">
              <span>Possible factors</span>
              <span className="research-tag">Research preview</span>
            </div>
            <ol className="paper-factors">
              {research.factors.slice(0, 3).map((f) => (
                <li key={f.id}>
                  <strong>{f.title}</strong>
                  <span>{f.askDoctor}</span>
                </li>
              ))}
            </ol>
            <p className="paper-note">{research.disclaimer}</p>
          </>
        )}

        <hr />
        <div className="paper-label">
          <span>Questions for the visit</span>
          <button className="paper-link" onClick={() => setEditing((v) => !v)}>
            {editing ? "Done" : "Edit"}
          </button>
        </div>
        <Questions questions={questions} editing={editing} />

        <hr />
        <span className="paper-label">Caregiver notes</span>
        {notes.map((n) => (
          <div key={("id" in n ? n.id : "") + n.date + n.text} className="cg-note">
            <span className="cg-date display">{short(n.date)}</span>
            <div>
              <p>{n.text}</p>
              <span className="cg-by">— {n.by}</span>
            </div>
          </div>
        ))}
      </article>

      <p className="consent">
        <i aria-hidden />
        {dad.person.callName} agreed to share this with his doctor. Link expires in 7 days.
      </p>
      <div className="summary-actions">
        <button className="btn primary-v share" onClick={share}>
          Share with {dad.visit.doctor}
        </button>
        <button className="btn pdf" onClick={() => window.print()}>
          PDF
        </button>
      </div>
      <p className="portal">Send to clinic portal · coming soon</p>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

/* Questions: numbered, and editable in place */
function Questions({ questions, editing }: { questions: string[]; editing: boolean }) {
  const save = (next: string[]) => update((s) => ({ ...s, questions: next }));

  if (!editing) {
    return (
      <ol className="questions">
        {questions.filter((q) => q.trim()).map((q, i) => (
          <li key={i}>
            <span className="q-num">{i + 1}</span>
            {q}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <ol className="questions editing">
      {questions.map((q, i) => (
        <li key={i}>
          <span className="q-num">{i + 1}</span>
          <textarea
            value={q}
            rows={2}
            aria-label={`Question ${i + 1}`}
            onChange={(e) => save(questions.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <button className="q-remove" aria-label={`Remove question ${i + 1}`} onClick={() => save(questions.filter((_, j) => j !== i))}>
            ×
          </button>
        </li>
      ))}
      {questions.length < 5 && (
        <li>
          <button className="paper-link" onClick={() => save([...questions, ""])}>+ Add a question</button>
        </li>
      )}
    </ol>
  );
}

/* A 30-day strip: one mark per day, oldest on the left */
function Strip({ kind }: { kind: "exits" | "broken" | "doses" }) {
  const recent = monthDays[monthDays.length - 14];
  return (
    <span className={`strip strip-${kind}`} aria-hidden>
      {monthDays.map((d) => {
        let cls = "";
        if (kind === "exits") cls = dad.month.exitDates.includes(d) ? "on" : "";
        if (kind === "broken") cls = dad.month.brokenDates.includes(d) ? (d >= recent ? "on recent" : "on") : "";
        if (kind === "doses") cls = dad.month.missedDoseDates.includes(d) ? "missed" : "";
        return <i key={d} className={cls} />;
      })}
    </span>
  );
}

/* What goes in the message to the doctor */
function shareText(s: AppState) {
  const questions = (s.questions ?? defaultQuestions).filter((q) => q.trim());
  const factors = s.consent && s.research ? s.research.factors.slice(0, 3) : [];
  return [
    `${dad.person.fullName}, ${dad.person.age}: last 30 days (${short(dad.month.from)} – ${short(dad.month.to)})`,
    `For ${dad.visit.doctor}, ${dad.visit.place}, visit on ${short(dad.visit.date)}.`,
    "",
    overviewText(s.shares),
    "",
    ...sharedObservations(s.shares).map((o) => `• ${o.value} ${o.label} (${o.sub})`),
    ...(s.forDoctor.length ? ["", "Flagged by the family:", ...s.forDoctor.map((id) => flaggedText(id, s.shares)).filter(Boolean).map((t) => `• ${t}`)] : []),
    ...(factors.length
      ? ["", "Possible factors to discuss (research preview, not FDA cleared, not a diagnosis):", ...factors.map((f) => `• ${f.title}: ${f.askDoctor}`)]
      : []),
    ...(questions.length ? ["", "Questions for the visit:", ...questions.map((q, i) => `${i + 1}. ${q}`)] : []),
    "",
    "Prepared by the family from home devices and notes. Not a clinical assessment.",
  ].join("\n");
}
