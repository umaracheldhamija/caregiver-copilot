"use client";

import { useState, useSyncExternalStore } from "react";
import { dad } from "@/lib/dad";
import { update, useAppState, type Shares } from "@/lib/store";

// Set up with Dad, while he can decide. Three steps: who's in the circle,
// what he says yes to (everything starts off), and who carries out his choices later.

export const SHARE_OPTIONS: { key: keyof Shares; name: string; sub: string }[] = [
  { key: "door", name: "Leaving home at night", sub: "Front door sensor, 10 PM – 7 AM" },
  { key: "sleep", name: "Sleep patterns", sub: "Broken nights and when they happen" },
  { key: "meds", name: "Medicines", sub: "Whether each dose was logged in Apple Health" },
  { key: "location", name: "Location", sub: "Only while he's outside at night" },
];
export const NEVER = ["Cameras or microphones in his home", "A minute-by-minute activity feed"];

const noop = () => () => {};

export default function Onboarding() {
  const { setupAt, shares } = useAppState();
  const mounted = useSyncExternalStore(noop, () => true, () => false); // the saved state only exists in the browser
  const [step, setStep] = useState(0);
  const [proxy, setProxy] = useState(false);

  if (!mounted || setupAt) return null;

  const me = dad.careCircle.find((p) => p.isMe)!;
  const chosen = SHARE_OPTIONS.filter((o) => shares[o.key]).length;
  const toggle = (key: keyof Shares) => update((s) => ({ ...s, shares: { ...s.shares, [key]: !s.shares[key] } }));
  const finish = () => update((s) => ({ ...s, setupAt: new Date().toISOString() }));

  return (
    <div className="onboard" role="dialog" aria-modal aria-label="Set up with Dad">
      <div className="onboard-steps" aria-hidden>
        {[0, 1, 2].map((i) => (
          <i key={i} className={i <= step ? "on" : ""} />
        ))}
      </div>

      {step === 0 && (
        <section className="onboard-body" key="who">
          <p className="eyebrow">Set up with {dad.person.callName}</p>
          <h1 className="display">Do this together, while he can decide.</h1>
          <div className="onboard-person">
            <span className="avatar dad" aria-hidden>R</span>
            <div>
              <strong>{dad.person.fullName}, {dad.person.age}</strong>
              <span>{dad.person.condition} · {dad.person.home}</span>
            </div>
          </div>
          <span className="paper-label">His care circle</span>
          <ul className="onboard-circle">
            {dad.careCircle.map((p) => (
              <li key={p.name}>
                <span className={`avatar ${p.isMe ? "me" : ""}`}>{p.initial}</span>
                <span>{p.name}{p.isMe ? " (you)" : ""}</span>
                <span className="muted">{p.role}</span>
              </li>
            ))}
          </ul>
          <p className="onboard-note">Nothing is shared with anyone until {dad.person.callName} says yes.</p>
          <button className="btn primary-v onboard-next" onClick={() => setStep(1)}>Start with {dad.person.callName}</button>
        </section>
      )}

      {step === 1 && (
        <section className="onboard-body" key="what">
          <p className="eyebrow">Step 2 of 3 · {dad.person.callName} chooses</p>
          <h1 className="display">What does {dad.person.callName} say yes to?</h1>
          <p className="onboard-note">Everything starts off. Hand him the phone.</p>
          <ul className="share-list">
            {SHARE_OPTIONS.map((o) => (
              <li key={o.key}>
                <div>
                  <span className="share-name">{o.name}</span>
                  <span className="share-sub">{o.sub}</span>
                </div>
                <button
                  className={`switch ${shares[o.key] ? "on" : ""}`}
                  role="switch"
                  aria-checked={shares[o.key]}
                  aria-label={o.name}
                  onClick={() => toggle(o.key)}
                >
                  <i aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <span className="paper-label">Never, whatever he picks</span>
          <ul className="never-list">
            {NEVER.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <button className="btn primary-v onboard-next" onClick={() => setStep(2)}>
            {chosen ? `Next · ${chosen} of ${SHARE_OPTIONS.length} chosen` : "Next · nothing shared"}
          </button>
        </section>
      )}

      {step === 2 && (
        <section className="onboard-body" key="later">
          <p className="eyebrow">Step 3 of 3 · Later on</p>
          <h1 className="display">Who carries out his choices?</h1>
          <p className="onboard-note">
            As things change, {me.name} keeps to what {dad.person.callName} chose today, as his health care proxy. He can
            change any of it while he&apos;s able to.
          </p>
          <label className="research-consent">
            <input type="checkbox" checked={proxy} onChange={(e) => setProxy(e.target.checked)} />
            <span>
              {dad.person.callName} agreed, and {me.name} is his health care proxy. The research model is asked about
              separately.
            </span>
          </label>
          <button className="btn primary-v onboard-next" disabled={!proxy} onClick={finish}>Done</button>
          <button className="paper-link quiet onboard-back" onClick={() => setStep(1)}>Back</button>
        </section>
      )}
    </div>
  );
}
