"use client";

import { useState } from "react";
import { dad } from "@/lib/dad";
import type { ResearchResult } from "@/lib/research";
import { getState, update, useAppState } from "@/lib/store";

// RESEARCH PREVIEW. Possible reasons behind the pattern, from the research model on Modal.
// It only runs after Dad's consent is recorded, and the family can withdraw it at any time.
// Not FDA cleared. Not a diagnosis.

export default function Research() {
  const { consent, research, trials } = useAppState();
  const [agreed, setAgreed] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null); // a factor id

  async function run() {
    const given = getState().consent ?? { by: `${dad.person.callName}, with Maria as health care proxy`, at: new Date().toISOString() };
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent: given, notes: getState().notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      update((s) => ({ ...s, consent: given, research: data as ResearchResult }));
      setOpen((data as ResearchResult).factors[0]?.id ?? null);
    } catch {
      setError("Couldn’t run the model. Try again.");
    }
    setRunning(false);
  }

  function withdraw() {
    update((s) => ({ ...s, consent: null, research: null }));
    setAgreed(false);
    setOpen(null);
  }

  const badge = <span className="research-badge">Research only · Not FDA cleared · Not a diagnosis</span>;

  if (!consent || !research) {
    return (
      <article className="research is-locked">
        <div className="insight-head">
          <span className="insight-eyebrow">What might be behind this?</span>
          <span className="research-lock" aria-hidden />
        </div>
        <p className="research-lede">
          A research model looks at sleep, activity, medicine times and your notes, and suggests possible reasons to talk
          through with {dad.visit.doctor}.
        </p>
        {badge}
        <label className="research-consent">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>{dad.person.callName} agreed to this, with Maria as his health care proxy. You can withdraw it any time.</span>
        </label>
        <button className="btn primary-v research-run" disabled={!agreed || running} onClick={run}>
          {running ? "Running on Modal…" : "Run the research model"}
        </button>
        {error && <p className="sheet-error">{error}</p>}
      </article>
    );
  }

  return (
    <article className="research">
      <div className="insight-head">
        <span className="insight-eyebrow">Possible reasons</span>
        <span className="insight-basis">From the last 7 days</span>
      </div>
      {badge}

      <div className="research-odds">
        {research.predictions.map((p) => (
          <div key={p.label}>
            <span className="odds-value display">{p.value.replace("About ", "")}</span>
            <span className="odds-label">{p.label}</span>
            <span className="odds-basis">{p.basis}</span>
          </div>
        ))}
      </div>

      <ol className="factors">
        {research.factors.map((f) => {
          const isOpen = open === f.id;
          return (
            <li key={f.id} className={isOpen ? "is-open" : ""}>
              <button className="factor-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : f.id)}>
                <span className="factor-meter" aria-hidden>
                  <i style={{ width: `${Math.round(f.score * 100)}%` }} />
                </span>
                <span className="factor-title">{f.title}</span>
                <span className="factor-signal">{f.signal}</span>
              </button>
              {isOpen && (
                <div className="factor-body">
                  <p>{f.detail}</p>
                  <span className="factor-label">What we saw</span>
                  <ul>
                    {f.evidence.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                  <span className="factor-label">Try at home</span>
                  <p>{f.tryAtHome}</p>
                  <TryIt factorId={f.id} title={f.tryAtHome} trial={trials.find((t) => t.factorId === f.id)} />
                  <span className="factor-label">Ask {dad.visit.doctor}</span>
                  <p>{f.askDoctor}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <p className="research-disclaimer">{research.disclaimer}</p>
      <div className="research-foot">
        <span className={`engine is-${research.engine ?? "in-app"}`}>
          {research.engine === "modal" ? "Ran on Modal" : "Ran in the app"}
        </span>
        <button className="paper-link quiet" onClick={withdraw}>Withdraw consent</button>
      </div>
    </article>
  );
}

/* "What works at home": the family tries one change for a week, and the devices measure
   whether nights got better. With opt-in, anonymized results teach the model what helps. */
function TryIt({ factorId, title, trial }: { factorId: string; title: string; trial?: { startedAt: string } }) {
  const { improveModel } = useAppState();
  if (!trial) {
    return (
      <button
        className="try-it"
        onClick={() =>
          update((s) => ({ ...s, trials: [...s.trials, { factorId, title, startedAt: new Date().toISOString() }] }))
        }
      >
        Try this for a week
      </button>
    );
  }
  const start = new Date(trial.startedAt);
  const end = new Date(start.getTime() + 7 * 86_400_000);
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return (
    <div className="trial">
      <strong>Trying since {fmt(start)}</strong>
      <span>
        On {fmt(end)} we&apos;ll compare his nights with the week before.
        {improveModel ? " The anonymized result helps other families." : ""}
      </span>
      <button
        className="paper-link quiet"
        onClick={() => update((s) => ({ ...s, trials: s.trials.filter((t) => t.factorId !== factorId) }))}
      >
        Stop
      </button>
    </div>
  );
}
