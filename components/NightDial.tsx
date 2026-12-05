"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  formatDuration,
  minutesAsleep,
  minutesIntoNight,
  NIGHT_MINUTES,
  type Night,
  type TimedItem,
} from "@/lib/dad";

// The night as a half circle you can scrub: 10 PM on the left, 7 AM on the right.
// Drag the handle (or use the arrow keys) to replay what happened at any moment.
const W = 320;
const H = 178;
const CX = W / 2;
const CY = 166;
const R = 134;
const STROKE = 14;

type Props = {
  night: Night;
  out: [string, string];
  outLabel: string;
  sleepLine: string;
  timeline: TimedItem[];
  muted?: boolean; // after Maria checks in, the coral calms down
};

function point(t: number, r = R) {
  const angle = Math.PI * (1 - t); // t = 0 is 10 PM, t = 1 is 7 AM
  return { x: CX + r * Math.cos(angle), y: CY - r * Math.sin(angle) };
}

function arc(t1: number, t2: number, r = R) {
  const a = point(t1, r);
  const b = point(t2, r);
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/** "2:10 AM" -> "02:10" */
function to24(label: string): string {
  const [time, meridiem] = label.split(" ");
  const [h, m] = time.split(":").map(Number);
  const hour = (h % 12) + (meridiem === "PM" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** minutes after 10 PM -> "2:10 AM" */
function clockLabel(minutes: number): string {
  const total = (22 * 60 + Math.round(minutes)) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

const SNAP_MINUTES = 6; // the handle snaps to an event within this distance
const STEP = 5; // arrow keys move 5 minutes

export default function NightDial({ night, out, outLabel, sleepLine, timeline, muted = false }: Props) {
  const tOf = (clock: string) => minutesIntoNight(clock) / NIGHT_MINUTES;
  const outT: [number, number] = [tOf(out[0]), tOf(out[1])];
  const events = timeline.map((e) => ({ ...e, m: minutesIntoNight(to24(e.time)) }));

  // Where the handle is, in minutes after 10 PM. It rests at 7 AM, the end of the night,
  // so the coral moment stays visible.
  const restAt = NIGHT_MINUTES;
  const [minute, setMinute] = useState(restAt);
  const [scrubbed, setScrubbed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [intro, setIntro] = useState(true); // the opening sweep
  const svgRef = useRef<SVGSVGElement>(null);

  // On first view, the handle sweeps through the whole night once.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntro(false);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 1100;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setMinute(eased * restAt);
      if (p < 1) frame = requestAnimationFrame(tick);
      else setIntro(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [restAt]);

  function snap(m: number) {
    const near = events.find((e) => Math.abs(e.m - m) <= SNAP_MINUTES);
    return near ? near.m : Math.round(m);
  }

  function minuteFromPointer(e: PointerEvent) {
    const svg = svgRef.current;
    if (!svg) return minute;
    const box = svg.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    const y = ((e.clientY - box.top) / box.height) * H;
    let angle = Math.atan2(CY - y, x - CX); // 0 on the right, PI on the left
    if (angle < 0) angle = x < CX ? Math.PI : 0; // below the line: pin to the nearest end
    return (1 - angle / Math.PI) * NIGHT_MINUTES;
  }

  function onPointerDown(e: PointerEvent) {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setDragging(true);
    setScrubbed(true);
    setMinute(snap(minuteFromPointer(e)));
  }
  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    setMinute(snap(minuteFromPointer(e)));
  }
  function onPointerUp() {
    setDragging(false);
  }

  function onKeyDown(e: KeyboardEvent) {
    const moves: Record<string, number> = {
      ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP, PageUp: 30, PageDown: -30,
    };
    if (e.key === "Home" || e.key === "End") {
      setMinute(e.key === "Home" ? 0 : NIGHT_MINUTES);
    } else if (e.key === "Escape") {
      setScrubbed(false);
      setMinute(restAt);
      return;
    } else if (moves[e.key]) {
      setMinute((m) => Math.max(0, Math.min(NIGHT_MINUTES, m + moves[e.key])));
    } else return;
    e.preventDefault();
    setScrubbed(true);
  }

  // What was happening at the handle's moment?
  const t = minute / NIGHT_MINUTES;
  const outside = t >= outT[0] && t <= outT[1];
  const asleep = night.sleep.some(([s, end]) => minute >= minutesIntoNight(s) && minute <= minutesIntoNight(end));
  const event = events.find((e) => Math.abs(e.m - minute) <= 2);
  const state = outside ? "Outside the house" : asleep ? "Asleep" : "Awake, out of bed";
  const handle = point(t);
  // Before the handle: full strength. After it: faded. Only while replaying.
  const replaying = scrubbed || intro;
  const playedT = Math.max(t, 0.0001);
  const wedgeEnd = point(playedT, R + 40);
  const wedgeStart = point(0, R + 40);

  return (
    <figure className={`dial ${muted ? "is-muted" : ""} ${dragging ? "is-dragging" : ""}`}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-hidden
      >
        <defs>
          <linearGradient id="sleepFill" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#B3A3E6" />
            <stop offset="1" stopColor="#7E66C9" />
          </linearGradient>
          {/* Everything before the handle is shown at full strength */}
          <clipPath id="played">
            <path
              d={`M ${CX} ${CY} L ${wedgeStart.x} ${wedgeStart.y} A ${R + 40} ${R + 40} 0 0 1 ${wedgeEnd.x} ${wedgeEnd.y} L ${CX} ${CY} Z`}
            />
          </clipPath>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        {/* A wide invisible band so the arc is easy to grab */}
        <path d={arc(0, 1)} stroke="transparent" strokeWidth={48} fill="none" className="dial-hit" />

        <path d={arc(0, 1)} stroke="#EFEAF5" strokeWidth={STROKE} strokeLinecap="round" fill="none" />

        {(replaying ? [false, true] : [true]).map((played) => (
          <g key={String(played)} clipPath={played && replaying ? "url(#played)" : undefined} opacity={played ? 1 : intro ? 0 : 0.3}>
            {night.sleep.map(([s, end]) => (
              <path
                key={s}
                d={arc(tOf(s) + 0.004, tOf(end) - 0.004)}
                stroke="url(#sleepFill)"
                strokeWidth={STROKE}
                strokeLinecap="round"
                fill="none"
              />
            ))}
            <path className="dial-out-glow" d={arc(outT[0], outT[1])} stroke="#FF7A59" strokeWidth={STROKE + 10} strokeLinecap="round" fill="none" filter="url(#glow)" opacity={0.45} />
            <path className="dial-out" d={arc(outT[0], outT[1])} stroke="#E8613F" strokeWidth={STROKE + 4} strokeLinecap="round" fill="none" />
          </g>
        ))}

        {/* Event ticks just outside the arc */}
        {events.map((e) => {
          const a = point(e.m / NIGHT_MINUTES, R + STROKE / 2 + 5);
          return <circle key={e.time} cx={a.x} cy={a.y} r={e.important ? 2.6 : 2} className={e.important ? "tick important" : "tick"} />;
        })}

        <g className="dial-handle" transform={`translate(${handle.x} ${handle.y})`}>
          <circle r={15} className="handle-halo" />
          <circle r={10} className="handle-knob" />
          <circle r={3.5} className={`handle-dot ${outside ? "out" : ""}`} />
        </g>
      </svg>

      {/* The real control for keyboards and screen readers */}
      <div
        className="dial-slider"
        role="slider"
        tabIndex={0}
        aria-label="Replay last night"
        aria-valuemin={0}
        aria-valuemax={NIGHT_MINUTES}
        aria-valuenow={Math.round(minute)}
        aria-valuetext={`${clockLabel(minute)}, ${event ? event.text : state}`}
        onKeyDown={onKeyDown}
      />

      <span className="dial-out-label" style={{ left: `${(point((outT[0] + outT[1]) / 2, R + 30).x / W) * 100}%` }}>
        {outLabel}
      </span>

      <button
        className="dial-center"
        onClick={() => {
          setScrubbed(false);
          setMinute(restAt);
        }}
        tabIndex={scrubbed ? 0 : -1}
        aria-label={scrubbed ? "Back to the night summary" : undefined}
      >
        {scrubbed ? (
          <>
            <span className="dial-total display">{clockLabel(minute)}</span>
            <span className={`dial-sub ${outside ? "is-out" : ""}`}>
              {event ? `${event.text} · ${event.source}` : state}
            </span>
          </>
        ) : (
          <>
            <span className="dial-total display">{formatDuration(minutesAsleep(night))}</span>
            <span className="dial-sub">{sleepLine}</span>
          </>
        )}
      </button>

      <span className="dial-end dial-start">10 PM</span>
      <span className="dial-end dial-finish">7 AM</span>
      <span className="dial-hint">{scrubbed ? "Tap the center to go back" : "Drag along the night to replay it"}</span>
    </figure>
  );
}
