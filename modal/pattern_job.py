"""Dad's night data, analysed on Modal.

Three jobs behind one URL:
  POST /pattern   which recent nights were broken, and when in the night the events cluster
  POST /research  RESEARCH PREVIEW, only with consent: possible contributing factors,
                  a short-term prediction, and what to try or ask. Not FDA cleared. Not a diagnosis.
  POST /baseline  his normal: learns Dad's own baseline from 23 days and flags drift from it.

Deploy (from the project folder):
    .venv/bin/modal deploy modal/pattern_job.py
Put the URL it prints into .env.local as MODAL_URL.
Try it locally without deploying:
    .venv/bin/modal run modal/pattern_job.py

lib/patterns.ts and lib/research.ts are the same logic in TypeScript, used when Modal
can't be reached. Keep them in step.
"""

import math

import modal

app = modal.App("caregiver-patterns")
image = modal.Image.debian_slim(python_version="3.12").pip_install("fastapi[standard]")

NIGHT_START = 22 * 60  # 10 PM
WINDOW = 90  # minutes: the length of the "most events happen here" band
BROKEN_AT = 2  # wake-ups or door events that make a night "broken"
MODEL = "night-factors v0.1 (research)"
DISCLAIMER = (
    "Research preview. Not evaluated or cleared by the FDA. Not a diagnosis. "
    "Share it with the care team; don’t act on it alone."
)


# ---------- helpers ----------

def minutes_into_night(clock: str) -> int:
    h, m = (int(x) for x in clock.split(":"))
    return (h * 60 + m - NIGHT_START) % (24 * 60)


def clock(minutes: int) -> str:
    total = (NIGHT_START + minutes) % (24 * 60)
    return f"{total // 60:02d}:{total % 60:02d}"


def spoken(c: str, with_meridiem: bool) -> str:
    h, m = (int(x) for x in c.split(":"))
    text = f"{h % 12 or 12}" + (f":{m:02d}" if m else "")
    return f"{text} {'PM' if h >= 12 else 'AM'}" if with_meridiem else text


MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def short_date(iso: str) -> str:
    _, m, d = iso.split("-")
    return f"{MONTHS[int(m) - 1]} {int(d)}"


def clip(text: str, limit: int = 100) -> str:
    return text if len(text) <= limit else text[:limit].rsplit(" ", 1)[0] + "…"


def hours_after(dose: str, night_minute: float) -> float:
    """Hours from a dose clock time (e.g. "21:00") to a moment in the night."""
    h, m = (int(x) for x in dose.split(":"))
    return ((NIGHT_START + night_minute) - (h * 60 + m)) % (24 * 60) / 60


def r0(x: float) -> str:
    """Round half up, the same way the TypeScript fallback does."""
    return str(math.floor(x + 0.5))


def r1(x: float) -> str:
    return f"{math.floor(x * 10 + 0.5) / 10:.1f}"


def mean(xs):
    return sum(xs) / len(xs) if xs else 0.0


def sigmoid(z: float) -> float:
    return 1 / (1 + math.exp(-z))


def signal(p: float) -> str:
    return "Strong signal" if p >= 0.8 else "Some signal" if p >= 0.5 else "Weak signal"


# ---------- job 1: the pattern ----------

def analyse(nights: list[dict]) -> dict:
    broken = [n for n in nights if len(n["events"]) >= BROKEN_AT]

    streak: list[dict] = []
    for n in reversed(nights):
        if len(n["events"]) < BROKEN_AT:
            break
        streak.insert(0, n)
    if not streak:
        return {"brokenDates": [], "streak": 0, "band": None, "text": "No broken nights lately.", "basis": f"Based on {len(nights)} nights"}

    times = [minutes_into_night(e["time"]) for n in streak for e in n["events"]]
    best = max(range(0, 9 * 60 - WINDOW + 1, 30), key=lambda s: sum(s <= t < s + WINDOW for t in times))
    start, end = clock(best), clock(best + WINDOW)

    counts = [len(n["events"]) for n in streak]
    missed = sum(n["amDose"] == "missed" for n in streak)
    lo, hi = min(counts), max(counts)
    per_night = f"{lo}" if lo == hi else f"{lo} to {hi}"
    text = (
        f"The last {len(streak)} nights were broken, with {per_night} door or out-of-bed events each night, "
        f"most between {spoken(start, False)} and {spoken(end, True)}."
    )
    if missed:
        text += f" The morning dose wasn’t logged after {missed} of them."

    return {
        "brokenDates": [n["date"] for n in broken],
        "streak": len(streak),
        "band": [start, end],
        "text": text,
        "basis": f"Based on {len(nights)} nights",
    }


# ---------- job 2: the research model ----------

def research(nights: list[dict], days: list[dict], meds: list[dict], notes: list[dict]) -> dict:
    """Scores four possible contributing factors from the devices and the family's notes.

    Each factor is a small logistic score over signals we can point to, so every
    result comes with the evidence behind it. Recent = the last 4 nights, earlier = the 3 before.
    """
    pattern = analyse(nights)
    recent_n, earlier_n = nights[-4:], nights[:-4]
    recent_d, earlier_d = days[-4:], days[:-4]
    band = pattern["band"] or ["01:00", "02:30"]
    b0, b1 = minutes_into_night(band[0]), minutes_into_night(band[1])

    # Signals
    naps_e, naps_r = mean([d["napMinutes"] for d in earlier_d]), mean([d["napMinutes"] for d in recent_d])
    steps_e, steps_r = mean([d["steps"] for d in earlier_d]), mean([d["steps"] for d in recent_d])
    steps_drop = 1 - steps_r / steps_e if steps_e else 0
    times = [minutes_into_night(e["time"]) for n in recent_n for e in n["events"]]
    in_band = sum(b0 <= t < b1 for t in times)
    events_e, events_r = mean([len(n["events"]) for n in earlier_n]), mean([len(n["events"]) for n in recent_n])
    hr_e, hr_r = mean([d["sleepHeartRate"] for d in earlier_d]), mean([d["sleepHeartRate"] for d in recent_d])
    missed_after = sum(n["amDose"] == "missed" for n in recent_n)
    doors_recent = sum(any(e["type"] == "door" for e in n["events"]) for n in recent_n)

    evening = next((m for m in meds if m["time"] >= "17:00"), None)
    first_wake = [min(minutes_into_night(e["time"]) for e in n["events"]) for n in recent_n if n["events"]]
    gap_h = hours_after(evening["time"], mean(first_wake)) if evening and first_wake else 0

    keywords = ("work", "late for", "going to", "confused", "thought it was")
    said = [n for n in notes if any(k in n["text"].lower() for k in keywords)]

    factors = []

    p = sigmoid(-3 + 0.04 * (naps_r - naps_e) + 4 * steps_drop + 2 * (in_band / len(times) if times else 0))
    factors.append({
        "id": "rhythm",
        "title": "His body clock may be shifting",
        "detail": "Longer naps and less daytime activity can push sleep later and break it up at night.",
        "score": round(p, 2), "signal": signal(p),
        "evidence": [
            f"Daytime naps up from {r0(naps_e)} to {r0(naps_r)} minutes a day (Apple Watch)",
            f"Steps down {r0(steps_drop * 100)}% (Apple Watch)",
            f"{in_band} of {len(times)} night events between {spoken(band[0], False)} and {spoken(band[1], True)} (Withings, Aqara)",
        ],
        "tryAtHome": "Daylight and a short walk before 3 PM, and keep naps under 30 minutes.",
        "askDoctor": "Would a set daily routine or light therapy help his sleep?",
    })

    p = sigmoid(-3.5 + 1.5 * (events_r - events_e) + 0.3 * (hr_r - hr_e))
    factors.append({
        "id": "sudden",
        "title": "A sudden change worth checking",
        "detail": "This started over a few days, not slowly. When sleep or confusion changes quickly, doctors often check for an infection, such as a urinary infection.",
        "score": round(p, 2), "signal": signal(p),
        "evidence": [
            f"{r1(events_r)} events a night lately, up from {r1(events_e)} (Withings, Aqara)",
            f"Heart rate during sleep up {r0(hr_r - hr_e)} beats a minute (Apple Watch)",
        ],
        "tryAtHome": "Write down bathroom trips at night and anything unusual, like a fever or pain.",
        "askDoctor": "Should we check for an infection, since this started suddenly?",
    })

    if evening:
        p = sigmoid(-1.5 + (1 if 3 <= gap_h <= 6 else 0) + 1.5 * (missed_after / len(recent_n)))
        factors.append({
            "id": "meds",
            "title": "Evening medicine timing",
            "detail": "Some antidepressants can disturb sleep when they are taken at night.",
            "score": round(p, 2), "signal": signal(p),
            "evidence": [
                f"{evening['name']} logged at {spoken(evening['time'], True)} each evening ({evening['source']})",
                f"Waking starts about {r0(gap_h)} hours later",
                f"Morning dose not logged after {missed_after} of the last {len(recent_n)} nights",
            ],
            "tryAtHome": "Don’t change the dose or the time on your own.",
            "askDoctor": f"Could taking {evening['name'].split()[0]} in the morning help his sleep?",
        })

    p = sigmoid(-1.5 + 2 * min(len(said), 1) + doors_recent / len(recent_n))
    factors.append({
        "id": "time",
        "title": "Mixing up night and day",
        "detail": "Getting up at night for work or an old routine can mean he isn’t sure what time it is.",
        "score": round(p, 2), "signal": signal(p),
        "evidence": [f"{n['by']}’s note, {short_date(n['date'])}: “{clip(n['text'])}”" for n in said[:1]]
        + [f"Front door opened on {doors_recent} of the last {len(recent_n)} nights (Aqara)"],
        "tryAtHome": "A night light, and a sign on the inside of the door: “It’s night-time. Go back to bed.”",
        "askDoctor": "What should we do on nights he tries to go out?",
    })

    factors.sort(key=lambda f: f["score"], reverse=True)

    # A short-term prediction, with its basis, from the last 7 nights (add-one smoothing).
    exits = sum(any(e["type"] == "door" for e in n["events"]) for n in nights)
    up = sum(bool(n["events"]) for n in nights)
    in_ten = lambda k: round((k + 1) / (len(nights) + 2) * 10)
    predictions = [
        {"label": "Front door opens tonight", "value": f"About {in_ten(exits)} in 10", "basis": f"{exits} of the last {len(nights)} nights"},
        {"label": "Up at least once tonight", "value": f"About {in_ten(up)} in 10", "basis": f"{up} of the last {len(nights)} nights"},
    ]

    return {"model": MODEL, "disclaimer": DISCLAIMER, "factors": factors, "predictions": predictions}


# ---------- job 3: his normal (a personal baseline model) ----------
#
# 1. Features: each day is 7 numbers (sleep, times up, door, heart rate, steps, naps, doses).
# 2. Train:    from his first TRAIN_DAYS days, learn his usual value for each feature (the mean)
#              and how much he normally varies (the standard deviation).
# 3. Score:    for every day, how many "usual variations" away from his normal is each feature?
#              That's a z-score. Combine the 7 into one drift score (root mean square).
# 4. Keep learning: after the first TRAIN_DAYS, each ordinary day is added to what he's learned
#              from, and his normal is re-learned from the last WINDOW of those days. Flagged
#              days are NOT learned from, so a slow decline can't quietly become "his normal".
# 5. Explain:  when he's been over the line for days in a row, report the features that
#              moved most, from what to what. It flags change for the doctor; it doesn't diagnose.

BASELINE_MODEL = "his-normal v0.2 (keeps learning)"
TRAIN_DAYS = 23
WINDOW = 28  # his normal is re-learned from his last 28 ordinary days, so very old habits age out
CAP = 4.0  # one wild number can count for at most 4, so it can't drown out the rest
FEATURES = [
    # id, label, unit, which of Dad's choices it needs, the least he can vary, decimals
    ("sleepHours", "Sleep", "h", "sleep", 0.25, 1),
    ("wakeUps", "Times up at night", "", "sleep", 0.5, 1),
    ("doorOpens", "Door opens at night", "", "door", 0.25, 1),
    ("sleepHeartRate", "Heart rate asleep", "bpm", "sleep", 1.0, 0),
    ("steps", "Steps", "", "sleep", 150.0, 0),
    ("napMinutes", "Naps", "min", "sleep", 5.0, 0),
    ("missedDoses", "Missed doses", "", "meds", 0.25, 1),
]
BASELINE_DISCLAIMER = (
    "Flags change from his own normal, for the doctor to evaluate. Not a diagnosis. Not FDA cleared."
)


def fmt(x: float, decimals: int) -> str:
    if decimals == 0:
        return f"{math.floor(x + 0.5):,}"
    return r1(x)


def join_words(words: list[str]) -> str:
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1]


def baseline(history: list[dict], shares: dict, flag_at: float) -> dict:
    features = [f for f in FEATURES if shares.get(f[3])]

    # 2. Train: his usual, and how much he usually varies, from the days he's learned from.
    def learn(days_seen: list[dict]) -> dict:
        normal = {}
        for fid, *_rest in features:
            xs = [day[fid] for day in days_seen]
            mu = sum(xs) / len(xs)
            sd = math.sqrt(sum((x - mu) ** 2 for x in xs) / len(xs))
            normal[fid] = (mu, max(sd, _rest[3]))
        return normal

    learned = history[:TRAIN_DAYS]  # the first TRAIN_DAYS are trusted as his normal
    normal = learn(learned)

    # 3. Score every day, in order. 4. After the first TRAIN_DAYS, learn from each ordinary day.
    days = []
    for i, day in enumerate(history):
        if i >= TRAIN_DAYS:
            normal = learn(learned[-WINDOW:])  # his normal as of yesterday
        zs = {}
        for fid, *_ in features:
            mu, sd = normal[fid]
            zs[fid] = (day[fid] - mu) / sd
        capped = [max(-CAP, min(CAP, z)) for z in zs.values()]
        score = math.sqrt(sum(z * z for z in capped) / len(capped)) if capped else 0.0
        days.append({
            "date": day["date"],
            "score": math.floor(score * 100 + 0.5) / 100,
            "flagged": score >= flag_at,
            "training": i < TRAIN_DAYS,
            "z": zs,
        })
        if i >= TRAIN_DAYS and score < flag_at:
            learned.append(day)  # an ordinary day: learn from it. A flagged day is left out.

    # How many days in a row, up to today, he's been over the line.
    streak = 0
    for day in reversed(days):
        if not day["flagged"] or day["training"]:
            break
        streak += 1

    # 5. Explain: the features that moved most over the streak, against his normal from before it.
    # (Flagged days aren't learned from, so his normal hasn't moved during the streak.)
    normal = learn(learned[-WINDOW:])
    drivers = []
    if streak:
        window = history[-streak:]
        for fid, label, unit, _share, _floor, dec in features:
            mu, sd = normal[fid]
            recent = sum(day[fid] for day in window) / streak
            z = (recent - mu) / sd
            drivers.append({
                "id": fid, "label": label, "unit": unit,
                "usual": fmt(mu, dec), "recent": fmt(recent, dec),
                "direction": "up" if z > 0 else "down",
                "z": math.floor(abs(z) * 10 + 0.5) / 10,
            })
        drivers.sort(key=lambda d: d["z"], reverse=True)
        drivers = [d for d in drivers if d["z"] >= 1][:3] or drivers[:1]  # only what really moved

    today = days[-1] if days else None
    together = sum(abs(z) >= 2 for z in today["z"].values()) if today else 0
    if streak:
        names = join_words([d["label"].lower() for d in drivers]).capitalize()
        headline = f"Drifting from his normal for {streak} days" if streak > 1 else "Off his normal today"
        moved = f"{names} are shifting together." if len(drivers) > 1 else f"{names} is well outside his usual."
        detail = f"{moved} Worth raising with the doctor."
    else:
        headline = "Within his normal"
        detail = "Nothing has drifted far from his usual for long."

    for day in days:
        del day["z"]
    basis = learned[-WINDOW:]
    return {
        "model": BASELINE_MODEL,
        "trainedOn": f"{short_date(basis[0]['date'])} – {short_date(basis[-1]['date'])} ({len(basis)} ordinary days)",
        "flagAt": flag_at,
        "features": len(features),
        "days": days,
        "streak": streak,
        "together": together,
        "drivers": drivers,
        "headline": headline,
        "detail": detail,
        "disclaimer": BASELINE_DISCLAIMER,
    }


# ---------- the web app Modal serves ----------

@app.function(image=image, min_containers=1)  # keep one warm so the demo never waits on a cold start
@modal.asgi_app()
def web():
    from fastapi import FastAPI, HTTPException

    api = FastAPI(title="Caregiver patterns")

    @api.post("/pattern")
    def pattern(payload: dict) -> dict:
        return analyse(payload.get("nights", []))

    @api.post("/research")
    def run_research(payload: dict) -> dict:
        consent = payload.get("consent") or {}
        if not consent.get("by") or not consent.get("at"):
            raise HTTPException(status_code=403, detail="The research model only runs with recorded consent.")
        return research(payload.get("nights", []), payload.get("days", []), payload.get("meds", []), payload.get("notes", []))

    @api.post("/baseline")
    def run_baseline(payload: dict) -> dict:
        return baseline(payload.get("history", []), payload.get("shares", {}), float(payload.get("flagAt", 2.0)))

    return api


@app.local_entrypoint()
def main():
    import json
    import pathlib

    d = json.loads(pathlib.Path("data/dad.json").read_text())
    print(json.dumps(analyse(d["nights"]), indent=2))
    print(json.dumps(research(d["nights"], d["days"], d["meds"], d["notes"]), indent=2, ensure_ascii=False))
    print(json.dumps(baseline(d["history"], {"door": True, "sleep": True, "meds": True}, 2.0), indent=2, ensure_ascii=False))
