"use client";

import Link from "next/link";
import { useEffect } from "react";
import { dad } from "@/lib/dad";
import { NEVER, SHARE_OPTIONS } from "@/components/Onboarding";
import { update, useAppState, type Shares } from "@/lib/store";

// Dad's choices, set while he can: nothing is shared until he says yes,
// and some things are never collected at all.

export default function SharesSheet({ onClose, onChanged }: { onClose: () => void; onChanged: (msg: string) => void }) {
  const { shares, consent } = useAppState();
  const others = dad.careCircle.filter((p) => !p.isMe).map((p) => p.name);
  const everyone = `you, ${others.slice(0, -1).join(", ")} and ${others[others.length - 1]}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function toggle(key: keyof Shares, name: string) {
    const on = !shares[key];
    update((s) => ({ ...s, shares: { ...s.shares, [key]: on } }));
    onChanged(on ? `${dad.person.callName} is sharing ${name.toLowerCase()}` : `${name} is private now`);
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet shares" role="dialog" aria-modal aria-label="What Dad shares" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <p className="eyebrow">Chosen by {dad.person.callName}</p>
        <h2 className="sheet-title display">What {dad.person.callName} shares</h2>
        <p className="shares-lede">
          {dad.person.callName} chose what {everyone} can see. Nothing is on until he says yes, and you hear about
          the exceptions, not every step.
        </p>

        <ul className="share-list">
          {SHARE_OPTIONS.map((o) => (
            <li key={o.key}>
              <div>
                <span className="share-name">{o.name}</span>
                <span className="share-sub">{o.sub}</span>
              </div>
              <Switch on={shares[o.key]} label={o.name} onClick={() => toggle(o.key, o.name)} />
            </li>
          ))}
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

        <span className="paper-label">Never, whatever he picks</span>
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
