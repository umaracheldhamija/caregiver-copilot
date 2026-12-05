import { formatDuration, minutesAsleep, NIGHT_MINUTES, minutesIntoNight, type Night } from "@/lib/dad";

// The night as a half circle: 10 PM on the left, 7 AM on the right.
// Violet = asleep, coral = the time he was out of the house, dots = out of bed.
const W = 310;
const H = 170;
const CX = W / 2;
const CY = 164;
const R = 128;

function point(t: number, r = R) {
  const angle = Math.PI * (1 - t); // t = 0 is 10 PM, t = 1 is 7 AM
  return { x: CX + r * Math.cos(angle), y: CY - r * Math.sin(angle) };
}

function arc(t1: number, t2: number) {
  const a = point(t1);
  const b = point(t2);
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${R} ${R} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

const t = (clock: string) => minutesIntoNight(clock) / NIGHT_MINUTES;

type Props = { night: Night; out: [string, string]; outLabel: string; sleepLine: string };

export default function NightDial({ night, out, outLabel, sleepLine }: Props) {
  const outMid = (t(out[0]) + t(out[1])) / 2;
  const labelAt = point(outMid, R + 24);

  return (
    <figure className="dial" aria-label={`Last night: ${formatDuration(minutesAsleep(night))} asleep. ${outLabel}.`}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="presentation">
        <path d={arc(0, 1)} stroke="#EBE6F3" strokeWidth={16} fill="none" />
        {night.sleep.map(([start, end]) => (
          <path key={start} className="dial-sleep" d={arc(t(start), t(end))} stroke="#9680CF" strokeWidth={16} fill="none" />
        ))}
        <path className="dial-out" d={arc(t(out[0]), t(out[1]))} stroke="#D65335" strokeWidth={22} fill="none" />
        {night.events
          .filter((e) => e.type === "up")
          .map((e) => {
            const p = point(t(e.time));
            return <circle key={e.time} cx={p.x} cy={p.y} r={4} fill="#5A3FC0" stroke="#fff" strokeWidth={1.5} />;
          })}
      </svg>
      <span className="dial-out-label" style={{ left: `${(labelAt.x / W) * 100}%`, top: labelAt.y - 8 }}>
        {outLabel}
      </span>
      <div className="dial-center">
        <span className="dial-total display">{formatDuration(minutesAsleep(night))}</span>
        <span className="dial-sub">{sleepLine}</span>
      </div>
      <span className="dial-end dial-start">10 PM</span>
      <span className="dial-end dial-finish">7 AM</span>
    </figure>
  );
}
