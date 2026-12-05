"use client";

import Link from "next/link";
import { useAppState } from "@/lib/store";

// READINESS: how complete Dad's picture is before his first memory evaluation, built from
// 5 proactive data inputs and fused in one graph. SAMPLE DATA for the demo. Everything here is
// a consideration for the physician to review. It does not diagnose or recommend treatment.

type Status = "done" | "partial" | "needed";
const STEPS: { label: string; detail: string; status: Status }[] = [
  { label: "Baseline learned", detail: "23 days of his own normal, 7 signals", status: "done" },
  { label: "Data collected", detail: "30 days · 4 devices · health record · family notes", status: "done" },
  { label: "Data needed", detail: "2 more weeks of voice check-ins", status: "partial" },
  { label: "Tests to consider", detail: "Plasma p-tau217 · APOE genotype · basic metabolic panel", status: "partial" },
  { label: "Tests analyzed", detail: "Sodium and p-tau217 (sample) · genotype pending", status: "partial" },
];
const SCORE = { done: 1, partial: 0.5, needed: 0 };
const completion = Math.round((STEPS.reduce((a, s) => a + SCORE[s.status], 0) / STEPS.length) * 100);

const INPUTS = [
  { id: "voice", name: "Voice biomarker", source: "Daily check-in recordings", finding: "Pauses between words up 18% vs his first week", strength: 0.6 },
  { id: "sleep", name: "Sleep and autonomic", source: "Withings, Apple Watch", finding: "Heart rate asleep 61 → 68 bpm, more wake-ups", strength: 0.8 },
  { id: "meds", name: "Medications", source: "MyChart", finding: "Sertraline 50 mg + hydrochlorothiazide 25 mg", strength: 0.7 },
  { id: "ptau", name: "Plasma p-tau217", source: "Blood test", finding: "Intermediate range (sample result)", strength: 0.5 },
  { id: "gene", name: "Genotype + literature gate", source: "APOE test, published studies", finding: "Pending. Only evidence-backed factors pass", strength: 0.3 },
];

export default function Readiness() {
  const { view } = useAppState();
  const isDad = view === "patient";
  const confidence = 72; // how sure the model is that the drift is real, not noise

  return (
    <div className="readiness">
      <header className="ready-head">
        <p className="eyebrow">Before Dr. Okafor · Thu, Dec 10</p>
        <h1 className="display">{isDad ? "Your health picture" : "Dad's readiness"}</h1>
        <span className="sample-tag">Sample data · for physician review</span>
      </header>

      {/* 1 + 3: completion and confidence */}
      <section className="ready-scores">
        <div className="score-ring" style={{ ["--p" as string]: completion }}>
          <strong>{completion}%</strong>
          <span>Complete</span>
        </div>
        <div className="score-side">
          <div>
            <span className="score-label">Confidence the change is real</span>
            <div className="score-bar"><i style={{ width: `${confidence}%` }} /></div>
            <span className="score-value">{confidence}% · 4 days over his normal, 3 signals together</span>
          </div>
        </div>
      </section>
      <ul className="ready-steps">
        {STEPS.map((s) => (
          <li key={s.label} className={`is-${s.status}`}>
            <span className="step-dot" aria-hidden>{s.status === "done" ? "✓" : s.status === "partial" ? "◐" : "○"}</span>
            <div>
              <strong>{s.label}</strong>
              <span>{s.detail}</span>
            </div>
          </li>
        ))}
      </ul>

      {/* Drug interaction, with his blood results */}
      <section className="ready-card is-alert">
        <span className="insight-eyebrow">Consideration for the physician</span>
        <h2>Sertraline and hydrochlorothiazide can both lower sodium</h2>
        <p>
          His shared blood results show sodium at <strong>131 mmol/L</strong> (usual range 135–145). Low sodium can cause
          confusion and tiredness that look like memory decline, and it&apos;s reversible. Worth ruling out before the
          memory evaluation.
        </p>
        <span className="ready-foot">From MyChart medications + shared lab results · sample data</span>
      </section>

      {/* p-tau217 */}
      <section className="ready-card">
        <span className="insight-eyebrow">Plasma p-tau217 analysis</span>
        <div className="ptau">
          <div className="ptau-scale">
            <i className="low" /><i className="mid" /><i className="high" />
            <b style={{ left: "52%" }} aria-label="His result" />
          </div>
          <div className="ptau-labels"><span>Low</span><span>Intermediate</span><span>High</span></div>
        </div>
        <p>
          Sample result in the <strong>intermediate</strong> range. On its own this doesn&apos;t rule Alzheimer&apos;s in or out;
          guidelines suggest a confirmatory test (PET or spinal fluid). For Dr. Okafor to interpret.
        </p>
      </section>

      {/* 2: five inputs */}
      <section className="ready-card">
        <span className="insight-eyebrow">5 proactive data inputs</span>
        <ul className="inputs">
          {INPUTS.map((i) => (
            <li key={i.id}>
              <div>
                <strong>{i.name}</strong>
                <span className="input-src">{i.source}</span>
                <span>{i.finding}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 4: graph synthesis */}
      <section className="ready-card">
        <span className="insight-eyebrow">Graph synthesis</span>
        <svg className="graph" viewBox="0 0 320 220" role="img" aria-label="Five data inputs joined into one brief for the physician">
          {INPUTS.map((n, k) => {
            const a = (-90 + k * 72) * (Math.PI / 180);
            const x = 160 + Math.cos(a) * 112, y = 112 + Math.sin(a) * 86;
            return (
              <g key={n.id}>
                <line x1={x} y1={y} x2="160" y2="112" className="graph-edge" strokeWidth={1 + n.strength * 4} />
                <circle cx={x} cy={y} r="7" className="graph-node" />
                <text x={x} y={y + (y > 112 ? 22 : -14)} textAnchor="middle" className="graph-label">{n.name.split(" ")[0]}</text>
              </g>
            );
          })}
          <line x1="225.8" y1="181.6" x2="266.5" y2="85.4" className="graph-cross" />
          <circle cx="160" cy="112" r="26" className="graph-hub" />
          <text x="160" y="109" textAnchor="middle" className="graph-hub-text">Brief for</text>
          <text x="160" y="122" textAnchor="middle" className="graph-hub-text">physician</text>
        </svg>
        <p>
          Each input is a node. Thicker lines carry more weight. Links between inputs, like medications and sleep,
          are checked against the literature first. The result: what to test first, so the evaluation is faster.
        </p>
      </section>

      <p className="paper-note">Flags change and gathers evidence for the physician. Not a diagnosis or treatment advice. Sample data.</p>
      <Link className="btn quiet" href="/summary">Open Dr. Okafor&apos;s brief</Link>
    </div>
  );
}
