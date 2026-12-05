"use client";

import { useEffect, useState } from "react";
import { baseline, FLAG_AT, type BaselineResult, type HistoryDay } from "@/lib/baseline";
import { dad } from "@/lib/dad";
import { update, useAppState } from "@/lib/store";
import { DRIFT_ID } from "@/lib/visit";

// HIS NORMAL. The model learns Dad's own baseline from his first 23 days, then scores how far
// each day drifts from it. Flags change for the doctor to evaluate. Never a diagnosis.

const H = 64; // chart height
const TOP = 4; // scores above this are drawn at the top

export default function HisNormal({ onAdded }: { onAdded: (added: boolean) => void }) {
  const { shares, forDoctor } = useAppState();
  const key = `${shares.door}${shares.sleep}${shares.meds}`;
  const [result, setResult] = useState<BaselineResult | null>(null);

  useEffect(() => {
    let live = true;
    const local = () => ({ ...baseline(dad.history as HistoryDay[], shares, FLAG_AT), engine: "in-app" as const });
    fetch("/api/baseline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shares }),
    })
      .then((r) => r.json())
      .then((r: BaselineResult) => live && setResult(r))
      .catch(() => live && setResult(local()));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!shares.door && !shares.sleep && !shares.meds) {
    return (
      <article className="his-normal is-empty">
        <span className="insight-eyebrow">His normal</span>
        <p className="research-lede">Dad isn&apos;t sharing any signals yet, so there&apos;s no normal to learn.</p>
      </article>
    );
  }

  const r = result;
  const added = forDoctor.includes(DRIFT_ID);
  const toggle = () => {
    update((s) => ({ ...s, forDoctor: added ? s.forDoctor.filter((x) => x !== DRIFT_ID) : [...s.forDoctor, DRIFT_ID] }));
    onAdded(!added);
  };
  const w = r ? 300 / r.days.length : 10;
  const y = (score: number) => H - (Math.min(score, TOP) / TOP) * (H - 4);
  const lineY = r ? y(r.flagAt) : 0;
  const trainEnd = r ? r.days.filter((d) => d.training).length * w : 0;

  return (
    <article className={`his-normal ${r?.streak ? "is-drifting" : ""}`}>
      <div className="insight-head">
        <span className="insight-eyebrow">His normal</span>
        <span className="insight-basis">{r ? `Learned from ${r.trainedOn.split(" (")[0]}` : "Learning…"}</span>
      </div>
      <p className="his-headline display">{r ? r.headline : "Comparing with his normal…"}</p>

      <svg className="drift-chart" viewBox={`0 0 300 ${H + 14}`} role="img" aria-label="Drift from his normal, day by day, over 30 days">
        <rect x="0" y="0" width={trainEnd} height={H} className="drift-train" />
        {r?.days.map((d, i) => (
          <rect
            key={d.date}
            x={i * w + 1.5}
            width={w - 3}
            y={y(d.score)}
            height={H - y(d.score)}
            rx="1.5"
            className={d.flagged && !d.training ? "drift-bar is-flagged" : d.training ? "drift-bar is-training" : "drift-bar"}
          />
        ))}
        <line x1="0" x2="300" y1={lineY} y2={lineY} className="drift-line" />
        <text x="2" y={H + 12} className="drift-label">Learning his normal</text>
        <text x={trainEnd + 2} y={H + 12} className="drift-label">Checked</text>
      </svg>

      {r && r.streak > 0 && (
        <>
          <p className="his-detail">{r.detail}</p>
          <ul className="drivers">
            {r.drivers.map((d) => (
              <li key={d.id}>
                <span className="driver-name">{d.label}</span>
                <span className="driver-move">
                  <span className="driver-usual">{d.usual}</span>
                  <span aria-label={d.direction === "up" ? "up to" : "down to"}>{d.direction === "up" ? " ↑ " : " ↓ "}</span>
                  <strong>{d.recent}</strong>
                  {d.unit && <span className="driver-unit"> {d.unit}</span>}
                </span>
              </li>
            ))}
          </ul>
          <button className={`insight-action ${added ? "is-added" : ""}`} onClick={toggle}>
            {added ? (
              <>
                <span aria-hidden>✓</span> On Dad&apos;s summary <span className="insight-undo">Remove</span>
              </>
            ) : (
              <>Ask {dad.visit.doctor} to evaluate →</>
            )}
          </button>
        </>
      )}
      {r && !r.streak && <p className="his-detail">{r.detail}</p>}

      {r && (
        <div className="his-foot">
          <span className={`engine is-${r.engine ?? "in-app"}`}>
            {r.engine === "modal" ? "Model ran on Modal" : "Model ran in the app"} · {r.features} signals
          </span>
          <p className="research-disclaimer">{r.disclaimer}</p>
        </div>
      )}
    </article>
  );
}
