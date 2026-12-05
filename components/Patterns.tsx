"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  dad,
  dayLabel,
  formatDuration,
  minutesAsleep,
  nightPercent,
  type Night,
  type NightEvent,
} from "@/lib/dad";
import { analyse, type PatternResult } from "@/lib/patterns";
import Link from "next/link";
import { update, useAppState } from "@/lib/store";
import Research from "@/components/Research";
import HisNormal from "@/components/HisNormal";

// Patterns answers: is last night a one-off, or part of something the doctor should hear about?
const nights = dad.nights as Night[];

// Shown instantly while the Modal pattern job is asked; the answer is the same logic.
const LOCAL = analyse(nights);

const EVENT = {
  up: { label: "Out of bed", source: "Withings mat" },
  door: { label: "Front door opened", source: "Aqara door" },
} as const;

/** "02:10" -> "2:10 AM" */
function clock12(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function shortDate(iso: string) {
  const { long } = dayLabel(iso);
  return long.split(", ")[1]; // "Dec 5"
}

export default function Patterns() {
  const { forDoctor, shares } = useAppState();
  const [view, setView] = useState<"week" | "month">("week");
  const [selected, setSelected] = useState<string | null>(null); // a night's date
  const [toast, setToast] = useState<string | null>(null);
  const [pattern, setPattern] = useState<PatternResult>(LOCAL);

  // Ask the pattern job (Modal, or the in-app fallback) once per visit.
  useEffect(() => {
    let live = true;
    fetch("/api/patterns")
      .then((r) => r.json())
      .then((p: PatternResult) => live && setPattern(p))
      .catch(() => live && setPattern({ ...LOCAL, engine: "in-app" }));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  function toggleForDoctor(id: string) {
    const adding = !forDoctor.includes(id);
    update((s) => ({
      ...s,
      forDoctor: adding ? [...s.forDoctor, id] : s.forDoctor.filter((x) => x !== id),
    }));
    setToast(adding ? "Added to the summary for Dr. Okafor" : "Removed from the summary");
  }

  function openNight(date: string) {
    setView("week");
    setSelected(date);
  }

  const first = nights[0].date;
  const last = nights[nights.length - 1].date;

  return (
    <div className="patterns">
      <header className="patterns-header">
        <h1 className="display">Patterns</h1>
        <div className={`segmented is-${view}`} role="group" aria-label="Time range">
          <span className="segmented-thumb" aria-hidden />
          <button aria-pressed={view === "week"} onClick={() => setView("week")}>Week</button>
          <button aria-pressed={view === "month"} onClick={() => setView("month")}>Month</button>
        </div>
      </header>
      <p className="patterns-range">
        {view === "week"
          ? `${nights.length} nights · ${shortDate(first)} – ${shortDate(last)}`
          : `30 nights · ${shortDate(dad.month.from)} – ${shortDate(dad.month.to)}`}
      </p>

      <HisNormal onAdded={(added) => setToast(added ? "Added to the summary for Dr. Okafor" : "Removed from the summary")} />

      {!shares.sleep ? (
        <article className="research is-locked">
          <div className="insight-head">
            <span className="insight-eyebrow">Sleep is private</span>
            <span className="research-lock" aria-hidden />
          </div>
          <p className="research-lede">
            Dad isn&apos;t sharing sleep patterns right now. You&apos;ll still hear if he leaves home at night.
          </p>
          <Link className="paper-link" href="/settings">See what Dad shares</Link>
        </article>
      ) : (
        <>
      {view === "week" ? (
        <WeekPanel pattern={pattern} meds={shares.meds} selected={selected} onSelect={(d) => setSelected(d === selected ? null : d)} />
      ) : (
        <MonthPanel onOpenNight={openNight} />
      )}

      <Insight
        key={view}
        eyebrow={view === "week" ? "Pattern · worth mentioning" : "Month · worth mentioning"}
        basis={view === "week" ? pattern.basis : "Based on 30 nights"}
        text={view === "week" ? pattern.text : dad.month.text}
        engine={view === "week" ? pattern.engine ?? "checking" : null}
        sources={view === "week" ? dad.pattern.sources : dad.month.sources}
        added={forDoctor.includes(view === "week" ? dad.pattern.id : dad.month.id)}
        onToggle={() => toggleForDoctor(view === "week" ? dad.pattern.id : dad.month.id)}
      />

      <Research />
        </>
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

/* ---------- Week: one row per night ---------- */

function WeekPanel(props: { pattern: PatternResult; meds: boolean; selected: string | null; onSelect: (date: string) => void }) {
  const { pattern, meds, selected, onSelect } = props;
  const [bandStart, bandEnd] = pattern.band ?? ["00:00", "00:00"];
  const isBroken = (n: Night) => pattern.brokenDates.includes(n.date);
  const night = nights.find((n) => n.date === selected);
  const band = {
    "--band-left": nightPercent(bandStart) / 100,
    "--band-width": (nightPercent(bandEnd) - nightPercent(bandStart)) / 100,
  } as CSSProperties;

  return (
    <section className={`night-sky ${meds ? "" : "no-meds"}`} aria-label="The last 7 nights">
      <div className="sky-head">
        <span>Nights · 10 PM – 7 AM</span>
        <span>AM dose</span>
      </div>

      <div className="sky-rows" style={band}>
        <div className="sky-band" aria-hidden />
        {nights.map((n) => {
          const { weekday, day } = dayLabel(n.date);
          const broken = isBroken(n);
          return (
            <button
              key={n.date}
              className={`sky-row ${broken ? "is-broken" : ""} ${selected === n.date ? "is-selected" : ""}`}
              aria-pressed={selected === n.date}
              aria-label={`${dayLabel(n.date).long}: ${n.events.length} events, dose ${n.amDose}`}
              onClick={() => onSelect(n.date)}
            >
              <span className="sky-day">
                <span>{weekday}</span>
                <span className="sky-num">{day}</span>
              </span>
              <span className="sky-track">
                {n.sleep.map(([s, e]) => (
                  <span
                    key={s}
                    className="sky-sleep"
                    style={{ left: `${nightPercent(s)}%`, width: `${nightPercent(e) - nightPercent(s)}%` }}
                  />
                ))}
                {n.events.map((ev) => (
                  <span key={ev.time} className={`sky-event ${ev.type}`} style={{ left: `${nightPercent(ev.time)}%` }} />
                ))}
              </span>
              <span className={`sky-dose ${n.amDose}`} />
            </button>
          );
        })}
      </div>

      <div className="sky-axis" aria-hidden>
        <span>10 PM</span>
        <span>1 AM</span>
        <span>4 AM</span>
        <span>7 AM</span>
      </div>

      <div className="sky-legend">
        <span><i className="lg-sleep" />Asleep</span>
        <span><i className="lg-up" />Out of bed</span>
        <span><i className="lg-door" />Front door</span>
        <span><i className="lg-missed" />Dose missed</span>
      </div>

      {night ? <NightDetail night={night} /> : <p className="sky-hint">Tap a night to see what happened.</p>}
    </section>
  );
}

function NightDetail({ night }: { night: Night }) {
  const items: { time: string; text: string; source: string; flag?: boolean }[] = [
    ...night.sleep.map(([s]: [string, string], i: number) => ({
      time: s,
      text: i === 0 ? "Fell asleep" : "Back to sleep",
      source: "Withings mat",
    })),
    ...night.events.map((e: NightEvent) => ({
      time: e.time,
      text: EVENT[e.type].label,
      source: EVENT[e.type].source,
      flag: e.type === "door",
    })),
  ].sort((a, b) => nightPercent(a.time) - nightPercent(b.time));

  return (
    <div className="sky-detail">
      <p className="sky-detail-title">
        <span className="display">{dayLabel(night.date).long}</span>
        <span>{formatDuration(minutesAsleep(night))} asleep</span>
      </p>
      <ol>
        {items.map((it) => (
          <li key={it.time + it.text} className={it.flag ? "is-flag" : ""}>
            <span className="tl-time">{clock12(it.time)}</span>
            <span className="tl-text">{it.text}</span>
            <span className="tl-source">{it.source}</span>
          </li>
        ))}
        <li className={night.amDose === "missed" ? "is-flag" : ""}>
          <span className="tl-time">9:00 AM</span>
          <span className="tl-text">{night.amDose === "missed" ? "Morning dose not logged" : "Morning dose taken"}</span>
          <span className="tl-source">Apple Health</span>
        </li>
      </ol>
    </div>
  );
}

/* ---------- Month: a 30-night calendar ---------- */

function MonthPanel({ onOpenNight }: { onOpenNight: (date: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const { month } = dad;

  // Every date from month.from to month.to, as "YYYY-MM-DD".
  const days: string[] = [];
  const start = new Date(`${month.from}T00:00:00Z`);
  const end = new Date(`${month.to}T00:00:00Z`);
  for (let d = start; d <= end; d = new Date(d.getTime() + 86_400_000)) days.push(d.toISOString().slice(0, 10));
  const lead = start.getUTCDay(); // empty cells before the first day, so weekdays line up

  const inWeek = (date: string) => nights.some((n) => n.date === date);
  const describe = (date: string) => {
    const parts = [
      month.brokenDates.includes(date) ? "Broken night" : "Slept through",
      month.exitDates.includes(date) && "left the house",
      month.missedDoseDates.includes(date) && "morning dose not logged",
    ].filter(Boolean);
    return parts.join(", ");
  };

  return (
    <section className="night-sky" aria-label="The last 30 nights">
      <div className="sky-head">
        <span>Last 30 nights</span>
        <span>{month.exitDates.length} times out</span>
      </div>
      <div className="month-grid">
        {["S", "M", "T", "W", "T", "F", "S"].map((w, i) => (
          <span key={i} className="month-weekday">{w}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => <span key={`pad${i}`} />)}
        {days.map((date) => {
          const broken = month.brokenDates.includes(date);
          const exit = month.exitDates.includes(date);
          const missed = month.missedDoseDates.includes(date);
          return (
            <button
              key={date}
              className={`month-day ${broken ? "is-broken" : ""} ${missed ? "is-missed" : ""} ${picked === date ? "is-picked" : ""}`}
              aria-pressed={picked === date}
              aria-label={`${dayLabel(date).long}: ${describe(date)}`}
              onClick={() => setPicked(picked === date ? null : date)}
            >
              {dayLabel(date).day}
              {exit && <i className="month-exit" />}
            </button>
          );
        })}
      </div>

      <div className="sky-legend">
        <span><i className="lg-broken" />Broken night</span>
        <span><i className="lg-door" />Left the house</span>
        <span><i className="lg-missed" />Dose missed</span>
      </div>

      {picked ? (
        <div className="month-pick">
          <p>
            <strong>{dayLabel(picked).long}.</strong> {describe(picked)}.
          </p>
          {inWeek(picked) && (
            <button className="link-button" onClick={() => onOpenNight(picked)}>
              See the night →
            </button>
          )}
        </div>
      ) : (
        <p className="sky-hint">Tap a day for details.</p>
      )}
    </section>
  );
}

/* ---------- The insight, and the one action that matters ---------- */

function Insight(props: {
  eyebrow: string;
  basis: string;
  text: string;
  sources: string[];
  added: boolean;
  onToggle: () => void;
  engine: "modal" | "in-app" | "checking" | null;
}) {
  return (
    <article className="insight">
      <div className="insight-head">
        <span className="insight-eyebrow">{props.eyebrow}</span>
        <span className="insight-basis">{props.basis}</span>
      </div>
      <p className="insight-text display">{props.text}</p>
      {props.engine && (
        <span className={`engine is-${props.engine}`}>
          {props.engine === "modal" ? "Found by the pattern job on Modal" : props.engine === "in-app" ? "Found in the app" : "Checking with Modal…"}
        </span>
      )}
      <div className="chips">
        {props.sources.map((s) => (
          <span key={s} className="chip">{s}</span>
        ))}
      </div>
      <button className={`insight-action ${props.added ? "is-added" : ""}`} onClick={props.onToggle}>
        {props.added ? (
          <>
            <span aria-hidden>✓</span> On Dad&apos;s summary <span className="insight-undo">Remove</span>
          </>
        ) : (
          <>Add to doctor summary →</>
        )}
      </button>
    </article>
  );
}
