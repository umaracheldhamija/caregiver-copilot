"use client";

import { useState, useSyncExternalStore } from "react";
import { dad } from "@/lib/dad";
import { DEMO_DEVICES, DEVICE_GROUPS, EHR_EXAMPLES, HOSPITALS } from "@/lib/catalog";
import { demoSetup, update, useAppState, type Shares } from "@/lib/store";

// First run, with no context. Usually a son or daughter setting this up for a parent.
// Caregiver path: who you care for, the care circle, devices, health records, Dad's own yes, data opt-ins.
// Patient path: Dad answers what his family may see, then gets a very simple home screen.

export const SHARE_OPTIONS: { key: keyof Shares; name: string; sub: string }[] = [
  { key: "door", name: "Leaving home at night", sub: "Front door sensor, 10 PM – 7 AM" },
  { key: "sleep", name: "Sleep patterns", sub: "Broken nights and when they happen" },
  { key: "meds", name: "Medicines", sub: "Whether each dose was logged" },
  { key: "location", name: "Location", sub: "Only while he's outside at night" },
];
export const NEVER = ["Cameras or microphones in his home", "A minute-by-minute activity feed", "Selling his data, ever"];

type Step = "role" | "person" | "circle" | "devices" | "allDevices" | "ehr" | "ehrExamples" | "dad" | "consent" | "data";
const CAREGIVER_STEPS: Step[] = ["devices", "circle", "dad", "data"];

const noop = () => () => {};

export default function Onboarding() {
  const { setupAt } = useAppState();
  const mounted = useSyncExternalStore(noop, () => true, () => false); // the saved state only exists in the browser
  const [step, setStep] = useState<Step>("role");
  const [path, setPath] = useState<"caregiver" | "patient">("caregiver");

  if (!mounted || setupAt) return null;

  const finish = (role: "caregiver" | "patient") =>
    update((s) => ({ ...s, setupAt: new Date().toISOString(), role, view: role }));
  const idx = CAREGIVER_STEPS.indexOf(step === "allDevices" ? "devices" : step === "ehrExamples" ? "ehr" : step === "consent" ? "dad" : step);

  return (
    <div className="onboard" role="dialog" aria-modal aria-label="Set up">
      {path === "caregiver" && idx >= 0 && (
        <div className="onboard-steps" aria-hidden>
          {CAREGIVER_STEPS.map((s, i) => (
            <i key={s} className={i <= idx ? "on" : ""} />
          ))}
        </div>
      )}

      {step === "role" && (
        <section className="onboard-body" key="role">
          <p className="eyebrow">Caregiver Copilot</p>
          <h1 className="display">All of {dad.person.callName}&apos;s care data in one place, read by an AI that learns his normal.</h1>
          <p className="onboard-note">Who&apos;s setting this up?</p>
          <button className="role-card" onClick={() => { setPath("caregiver"); setStep("devices"); }}>
            <strong>I&apos;m caring for someone</strong>
            <span>A parent, partner or friend whose memory is changing</span>
          </button>
          <button className="role-card" onClick={() => { setPath("patient"); setStep("consent"); }}>
            <strong>This is for me</strong>
            <span>My family invited me</span>
          </button>
          <button className="paper-link quiet onboard-back" onClick={demoSetup}>Use demo setup</button>
        </section>
      )}

      {step === "person" && (
        <section className="onboard-body" key="person">
          <p className="eyebrow">Step 1 of 6</p>
          <h1 className="display">Who are you caring for?</h1>
          <div className="onboard-person">
            <span className="avatar dad" aria-hidden>R</span>
            <div>
              <strong>{dad.person.fullName}, {dad.person.age}</strong>
              <span>Your dad · {dad.person.condition}</span>
              <span>{dad.person.home}</span>
            </div>
          </div>
          <p className="onboard-note">In this demo, Robert&apos;s profile is filled in for you.</p>
          <Next onClick={() => setStep("circle")} />
        </section>
      )}

      {step === "circle" && <CircleStep onNext={() => setStep("dad")} />}

      {step === "devices" && <DevicesStep onAll={() => setStep("allDevices")} onNext={() => setStep("circle")} />}
      {step === "allDevices" && <AllDevices onBack={() => setStep("devices")} />}

      {step === "ehr" && <EhrStep onExamples={() => setStep("ehrExamples")} onNext={() => setStep("dad")} />}
      {step === "ehrExamples" && (
        <section className="onboard-body" key="ehrx">
          <button className="paper-link onboard-back-top" onClick={() => setStep("ehr")}>‹ Back</button>
          <h1 className="display">Health record systems</h1>
          <p className="onboard-note">
            Connected through SMART on FHIR, the standard hospitals use to share records with apps a patient approves.
            Read-only: visits, medicines, diagnoses and test results.
          </p>
          <ul className="share-list">
            {EHR_EXAMPLES.map((e) => (
              <li key={e.name}>
                <div>
                  <span className="share-name">{e.name}</span>
                  <span className="share-sub">{e.what}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {step === "dad" && (
        <section className="onboard-body" key="dad">
          <p className="eyebrow">Step 3 of 4 · {dad.person.callName} says yes</p>
          <h1 className="display">Ask {dad.person.callName} what he&apos;ll share</h1>
          <p className="onboard-note">
            Nothing about {dad.person.callName} is shared until he says yes himself. Do it together now, or send him the
            question to answer on his own phone.
          </p>
          <button className="role-card" onClick={() => setStep("consent")}>
            <strong>{dad.person.callName} is here with me</strong>
            <span>Hand him the phone for one screen</span>
          </button>
          <button className="role-card" onClick={() => setStep("data")}>
            <strong>Send it to {dad.person.callName}</strong>
            <span>Everything stays off until he answers</span>
          </button>
        </section>
      )}

      {step === "consent" && (
        <DadConsent
          invitedBy={path === "patient"}
          onDone={() => (path === "patient" ? finish("patient") : setStep("data"))}
        />
      )}

      {step === "data" && <DataStep onDone={() => finish("caregiver")} />}
    </div>
  );
}

function Next({ onClick, label = "Continue", disabled = false }: { onClick: () => void; label?: string; disabled?: boolean }) {
  return (
    <button className="btn primary-v onboard-next" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}

/* ---------- Care circle: add as many caregivers as needed ---------- */
function CircleStep({ onNext }: { onNext: () => void }) {
  const { circle } = useAppState();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [role, setRole] = useState("Son");

  function add() {
    if (!name.trim()) return;
    update((s) => ({ ...s, circle: [...s.circle, { name: name.trim(), role, contact: contact.trim() }] }));
    setName("");
    setContact("");
  }

  return (
    <section className="onboard-body" key="circle">
      <p className="eyebrow">Step 2 of 4</p>
      <h1 className="display">Who else helps?</h1>
      <ul className="onboard-circle">
        {circle.map((p, i) => (
          <li key={p.name + i}>
            <span className={`avatar ${i === 0 ? "me" : ""}`}>{p.name[0]}</span>
            <span>{i === 0 ? `${p.name} (you)` : p.name}</span>
            <span className="muted">
              {p.isProxy ? `${p.role} · set this up` : p.role}
              {i > 0 && (
                <button
                  className="q-remove"
                  aria-label={`Remove ${p.name}`}
                  onClick={() => update((s) => ({ ...s, circle: s.circle.filter((_, j) => j !== i) }))}
                >
                  ×
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className="add-person">
        <input placeholder="Name, e.g. Sam" value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" />
        <input placeholder="Phone or email (optional)" value={contact} onChange={(e) => setContact(e.target.value)} aria-label="Phone or email" />
        <div className="role-chips" role="group" aria-label="Relationship">
          {["Son", "Daughter", "Partner", "Aide", "Friend"].map((r) => (
            <button key={r} aria-pressed={role === r} onClick={() => setRole(r)}>{r}</button>
          ))}
        </div>
        <button className="btn quiet" onClick={add} disabled={!name.trim()}>+ Add to the circle</button>
      </div>
      <p className="onboard-note">You set this up. Everyone else can read updates and add notes. Dad decides what they see.</p>
      <Next onClick={onNext} label={circle.length > 1 ? `Continue with ${circle.length} people` : "Continue"} />
    </section>
  );
}

/* ---------- Devices: the three with data, plus the full list ---------- */
export function DeviceRow({ id, name, what, demo }: { id: string; name: string; what: string; demo?: boolean }) {
  const { devices } = useAppState();
  const on = devices.includes(id);
  return (
    <li>
      <div>
        <span className="share-name">{name}</span>
        <span className="share-sub">{what}</span>
      </div>
      {demo ? (
        <button
          className={`connect ${on ? "is-on" : ""}`}
          onClick={() => update((s) => ({ ...s, devices: on ? s.devices.filter((d) => d !== id) : [...s.devices, id] }))}
        >
          {on ? "✓ Connected" : "Connect"}
        </button>
      ) : (
        <span className="soon">Coming soon</span>
      )}
    </li>
  );
}

function DevicesStep({ onAll, onNext }: { onAll: () => void; onNext: () => void }) {
  const { devices, ehr } = useAppState();
  const byId = (ids: string[]) => DEMO_DEVICES.filter((d) => ids.includes(d.id));
  const total = DEVICE_GROUPS.reduce((n, g) => n + g.devices.length, 0) + HOSPITALS.length;
  const connected = devices.length + (ehr ? 1 : 0);
  const connectAll = () =>
    update((s) => ({ ...s, devices: DEMO_DEVICES.map((d) => d.id), ehr: s.ehr ?? HOSPITALS[0].id }));
  return (
    <section className="onboard-body" key="devices">
      <p className="eyebrow">Step 1 of 4</p>
      <h1 className="display">Connect every source of his data</h1>
      <p className="onboard-note">The more it sees, the better the AI learns {dad.person.callName}&apos;s normal.</p>
      <button className="btn quiet connect-all" onClick={connectAll} disabled={connected === DEMO_DEVICES.length + 1}>
        {connected === DEMO_DEVICES.length + 1 ? "✓ Everything available is connected" : "Connect everything available"}
      </button>
      <span className="paper-label">Wearables and phone</span>
      <ul className="share-list">
        {byId(["apple-health"]).map((d) => <DeviceRow key={d.id} {...d} />)}
      </ul>
      <span className="paper-label">Home sensors</span>
      <ul className="share-list">
        {byId(["withings-sleep", "aqara-door"]).map((d) => <DeviceRow key={d.id} {...d} />)}
      </ul>
      <span className="paper-label">Health records</span>
      <EhrControls />
      <button className="paper-link" onClick={onAll}>See all {total} sources ›</button>
      <Next onClick={onNext} label={connected ? `Continue · ${connected} connected` : "Skip for now"} />
    </section>
  );
}

function AllDevices({ onBack }: { onBack: () => void }) {
  return (
    <section className="onboard-body" key="all">
      <button className="paper-link onboard-back-top" onClick={onBack}>‹ Back</button>
      <h1 className="display">Assistive tech for memory loss</h1>
      {DEVICE_GROUPS.map((g) => (
        <div key={g.title}>
          <span className="paper-label">{g.title}</span>
          <ul className="share-list">
            {g.devices.map((d) => (
              <DeviceRow key={d.id} {...d} />
            ))}
          </ul>
        </div>
      ))}
      <p className="onboard-note">No cameras or microphones, by design.</p>
    </section>
  );
}

/* ---------- Health records: opt-in, then pick the hospital ---------- */
export function EhrControls() {
  const { ehr } = useAppState();
  const [open, setOn] = useState(ehr !== null);
  const on = open || ehr !== null;
  return (
    <>
      <ul className="share-list">
        <li>
          <div>
            <span className="share-name">Connect hospital records</span>
            <span className="share-sub">Read-only. Puts visits and medicines next to what the devices see.</span>
          </div>
          <button
            className={`switch ${on ? "on" : ""}`}
            role="switch"
            aria-checked={on}
            aria-label="Connect hospital records"
            onClick={() => {
              setOn(!on);
              if (on) update((s) => ({ ...s, ehr: null }));
            }}
          >
            <i aria-hidden />
          </button>
        </li>
      </ul>
      {on && (
        <ul className="pick-list">
          {HOSPITALS.map((h) => (
            <li key={h.id}>
              <button aria-pressed={ehr === h.id} onClick={() => update((s) => ({ ...s, ehr: h.id }))}>
                <strong>{h.name}</strong>
                <span>{ehr === h.id ? "Connected (demo)" : h.system}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function EhrStep({ onExamples, onNext }: { onExamples: () => void; onNext: () => void }) {
  const { ehr } = useAppState();
  return (
    <section className="onboard-body" key="ehr">
      <p className="eyebrow">Step 4 of 6 · Optional</p>
      <h1 className="display">Add his health records?</h1>
      <EhrControls />
      <button className="paper-link" onClick={onExamples}>Which record systems work? ›</button>
      <Next onClick={onNext} label={ehr ? "Continue" : "Skip for now"} />
    </section>
  );
}

/* ---------- Dad's own yes: big type, one screen ---------- */
export function DadConsent({ invitedBy, onDone }: { invitedBy: boolean; onDone: () => void }) {
  const { shares } = useAppState();
  const toggle = (key: keyof Shares) => update((s) => ({ ...s, shares: { ...s.shares, [key]: !s.shares[key] } }));
  return (
    <section className="onboard-body consent-screen" key="consent">
      <p className="eyebrow">{invitedBy ? "Maria invited you" : `For ${dad.person.callName}`}</p>
      <h1 className="display">Robert, what can your family see?</h1>
      <p className="onboard-note">Everything is off until you say yes. You can change this any time.</p>
      <ul className="consent-list">
        {SHARE_OPTIONS.map((o) => (
          <li key={o.key}>
            <div>
              <strong>{o.name}</strong>
              <span>{o.sub.replace("he's", "you're")}</span>
            </div>
            <div className="yes-no" role="group" aria-label={o.name}>
              <button aria-pressed={!shares[o.key]} onClick={() => shares[o.key] && toggle(o.key)}>No</button>
              <button aria-pressed={shares[o.key]} onClick={() => !shares[o.key] && toggle(o.key)}>Yes</button>
            </div>
          </li>
        ))}
      </ul>
      <p className="onboard-note">Never: cameras, a minute-by-minute feed, or selling your data.</p>
      <Next
        label="That's my choice"
        onClick={() => {
          update((s) => ({ ...s, dadConsentAt: new Date().toISOString() }));
          onDone();
        }}
      />
    </section>
  );
}

/* ---------- Research and data: two separate opt-ins, both off ---------- */
export function DataOptIns() {
  const { improveModel, registries } = useAppState();
  const rows = [
    {
      key: "improveModel" as const,
      on: improveModel,
      name: "Help improve the model",
      sub: "Anonymized nights and what the family tried teach it which care changes help people like Dad.",
    },
    {
      key: "registries" as const,
      on: registries,
      name: "Share with research registries",
      sub: "Only if his doctor enrolls him in a study, such as EDoN or the AD Data Initiative (proposed partners).",
    },
  ];
  return (
    <ul className="share-list">
      {rows.map((r) => (
        <li key={r.key}>
          <div>
            <span className="share-name">{r.name}</span>
            <span className="share-sub">{r.sub}</span>
          </div>
          <button
            className={`switch ${r.on ? "on" : ""}`}
            role="switch"
            aria-checked={r.on}
            aria-label={r.name}
            onClick={() => update((s) => ({ ...s, [r.key]: !s[r.key] }))}
          >
            <i aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

function DataStep({ onDone }: { onDone: () => void }) {
  return (
    <section className="onboard-body" key="data">
      <p className="eyebrow">Step 4 of 4 · Optional</p>
      <h1 className="display">Research and data</h1>
      <p className="onboard-note">Both are off. Each is separate, anonymized, and can be withdrawn any time.</p>
      <DataOptIns />
      <p className="onboard-note">The research preview on Patterns asks for consent on its own. Research only, not FDA cleared.</p>
      <Next onClick={onDone} label="Finish setup" />
    </section>
  );
}
