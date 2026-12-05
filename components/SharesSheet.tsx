"use client";

import Link from "next/link";
import { useEffect } from "react";
import { dad } from "@/lib/dad";
import { update, useAppState, type Shares } from "@/lib/store";

// Dad stays in charge: he chooses what his children see. Quiet by default,
// only the exceptions are shared, and some things are never collected at all.

const NEVER = ["Cameras or microphones in his home", "Where he goes outside the house", "A minute-by-minute activity feed"];

export default function SharesSheet({ onClose, onChanged }: { onClose: () => void; onChanged: (msg: string) => void }) {
  const { shares, consent } = useAppState();
  const others = dad.careCircle.filter((p) => !p.isMe).map((p) => p.name);
  const everyone = `you, ${others.slice(0, -1).join(", ")} and ${others[others.length - 1]}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function toggle(key: keyof Shares, what: string) {
    const on = !shares[key];
    update((s) => ({ ...s, shares: { ...s.shares, [key]: on } }));
    onChanged(on ? `Sharing ${what} again` : `Stopped sharing ${what} with the family`);
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet shares" role="dialog" aria-modal aria-label="What Dad shares" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <p className="eyebrow">Set with {dad.person.callName}</p>
        <h2 className="sheet-title display">What {dad.person.callName} shares</h2>
        <p className="shares-lede">
          {dad.person.callName} decides what {everyone} can see. Quiet by default: you hear about the exceptions,
          not every step.
        </p>

        <ul className="share-list">
          <li>
            <div>
              <span className="share-name">Leaving home at night</span>
              <span className="share-sub">Front door sensor, 10 PM – 7 AM. {dad.person.callName} asked for this one.</span>
            </div>
            <span className="share-always">Always on</span>
          </li>
          <li>
            <div>
              <span className="share-name">Sleep patterns</span>
              <span className="share-sub">Broken nights and when they happen. Sleep mat and watch.</span>
            </div>
            <Switch on={shares.sleep} label="Sleep patterns" onClick={() => toggle("sleep", "sleep")} />
          </li>
          <li>
            <div>
              <span className="share-name">Medicines</span>
              <span className="share-sub">Whether each dose was logged in Apple Health.</span>
            </div>
            <Switch on={shares.meds} label="Medicines" onClick={() => toggle("meds", "medicines")} />
          </li>
          <li>
            <div>
              <span className="share-name">Research model</span>
              <span className="share-sub">
                {consent ? "On. Possible reasons, for the doctor visit only." : "Off. Asks first, and runs only with consent."}
              </span>
            </div>
            <Link className="paper-link" href="/patterns" onClick={onClose}>
              {consent ? "Review" : "Set up"}
            </Link>
          </li>
        </ul>

        <span className="paper-label">Never collected</span>
        <ul className="never-list">
          {NEVER.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>

        <button className="btn quiet" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

function Switch({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button className={`switch ${on ? "on" : ""}`} role="switch" aria-checked={on} aria-label={label} onClick={onClick}>
      <i aria-hidden />
    </button>
  );
}
