"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DadConsent, DataOptIns, DeviceRow, EhrControls, NEVER, SHARE_OPTIONS } from "@/components/Onboarding";
import { dad } from "@/lib/dad";
import { DEMO_DEVICES, DEVICE_GROUPS } from "@/lib/catalog";
import { startSetup, update, useAppState, type Shares } from "@/lib/store";

// Every choice in one place: what Dad shares, who sees it, what's connected,
// and the research and data opt-ins. Nothing here is on unless someone said yes.

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export default function Privacy() {
  const { shares, circle, dadConsentAt, consent } = useAppState();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [allDevices, setAllDevices] = useState(false);
  const toggle = (key: keyof Shares) => update((s) => ({ ...s, shares: { ...s.shares, [key]: !s.shares[key] } }));
  const total = DEVICE_GROUPS.reduce((n, g) => n + g.devices.length, 0);

  return (
    <div className="privacy">
      <header className="patterns-header">
        <h1 className="display">Settings</h1>
      </header>
      <p className="patterns-range">Privacy &amp; data. Nothing is on unless someone said yes.</p>

      <article className="research">
        <div className="insight-head">
          <span className="insight-eyebrow">What {dad.person.callName} shares</span>
          <span className="insight-basis">
            {dadConsentAt ? `His choice · ${shortDate(dadConsentAt)}` : "Waiting for his answer"}
          </span>
        </div>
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
        <button className="paper-link" onClick={() => setAsking(true)}>
          {dadConsentAt ? `Go over it again with ${dad.person.callName}` : `${dad.person.callName} is here with me`}
        </button>
      </article>

      <article className="research">
        <div className="insight-head">
          <span className="insight-eyebrow">Who can see it</span>
          <span className="insight-basis">{circle.length} {circle.length === 1 ? "person" : "people"}</span>
        </div>
        <ul className="onboard-circle">
          {circle.map((p, i) => (
            <li key={p.name + i}>
              <span className={`avatar ${i === 0 ? "me" : ""}`}>{p.name[0]}</span>
              <span>{i === 0 ? `${p.name} (you)` : p.name}</span>
              <span className="muted">{p.isProxy ? `${p.role} · set this up` : p.role}</span>
            </li>
          ))}
        </ul>
      </article>

      <article className="research">
        <div className="insight-head">
          <span className="insight-eyebrow">Connected</span>
          <span className="insight-basis">Read-only</span>
        </div>
        <ul className="share-list">
          {(allDevices ? DEVICE_GROUPS.flatMap((g) => g.devices) : DEMO_DEVICES).map((d) => (
            <DeviceRow key={d.id} {...d} />
          ))}
        </ul>
        <button className="paper-link" onClick={() => setAllDevices((v) => !v)}>
          {allDevices ? "Show less" : `See all assistive tech (${total})`}
        </button>
        <EhrControls />
      </article>

      <article className="research">
        <div className="insight-head">
          <span className="insight-eyebrow">Research and data</span>
          <span className="insight-basis">Each one separate</span>
        </div>
        <DataOptIns />
        <ul className="share-list">
          <li>
            <div>
              <span className="share-name">Research preview</span>
              <span className="share-sub">
                {consent ? `On since ${shortDate(consent.at)}. Research only, not FDA cleared.` : "Off. Asks first, on Patterns."}
              </span>
            </div>
            <Link className="paper-link" href="/patterns">{consent ? "Review" : "Set up"}</Link>
          </li>
        </ul>
      </article>

      <article className="research">
        <span className="insight-eyebrow">Never, whatever anyone picks</span>
        <ul className="never-list">
          {NEVER.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </article>

      <article className="research">
        <ul className="share-list is-solo">
          <li>
            <div>
              <span className="share-name">About Mandos</span>
              <span className="share-sub">Where the name comes from.</span>
            </div>
            <Link className="paper-link" href="/about">Read</Link>
          </li>
        </ul>
      </article>

      <div className="privacy-demo">
        <button
          className="btn quiet"
          onClick={() => {
            update((s) => ({ ...s, view: "patient" }));
            router.push("/");
          }}
        >
          View as {dad.person.callName}
        </button>
        <button className="btn quiet" onClick={startSetup}>Start setup again</button>
      </div>

      {asking && (
        <div className="onboard" role="dialog" aria-modal aria-label={`Ask ${dad.person.callName}`}>
          <DadConsent invitedBy={false} onDone={() => setAsking(false)} />
        </div>
      )}
    </div>
  );
}
