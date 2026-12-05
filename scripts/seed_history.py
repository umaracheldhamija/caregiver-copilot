"""Seed 30 days of Dad's daily features into data/dad.json as "history".

Each day becomes 7 numbers (the model's "features"). The last 7 days are computed from
the real demo nights and days already in dad.json, so everything on screen agrees.
The 23 days before that are generated with a fixed random seed, so every run gives the
same numbers. They follow data/dad.json "month": broken nights and a door exit on the
same dates the app already shows.

Run:  python3 scripts/seed_history.py
"""

import json
import pathlib
import random
from datetime import date, timedelta

PATH = pathlib.Path(__file__).resolve().parent.parent / "data" / "dad.json"
d = json.loads(PATH.read_text())
rng = random.Random(42)  # fixed seed: same "random" days every run


def minutes(clock: str) -> int:
    h, m = (int(x) for x in clock.split(":"))
    return h * 60 + m


def hours_asleep(spans) -> float:
    total = sum((minutes(b) - minutes(a)) % (24 * 60) for a, b in spans)
    return round(total / 60, 1)


# The last 7 days: straight from the demo data.
recent = []
for night, day in zip(d["nights"], d["days"]):
    recent.append({
        "date": night["date"],
        "sleepHours": hours_asleep(night["sleep"]),
        "wakeUps": len(night["events"]),  # every time he was up, door or not
        "doorOpens": sum(e["type"] == "door" for e in night["events"]),
        "sleepHeartRate": day["sleepHeartRate"],
        "steps": day["steps"],
        "napMinutes": day["napMinutes"],
        "missedDoses": int(night["amDose"] == "missed"),
    })

# The 23 days before: his normal, with the odd bad night the month view already shows.
broken = set(d["month"]["brokenDates"])
exits = set(d["month"]["exitDates"])
first_recent = date.fromisoformat(recent[0]["date"])
earlier = []
for back in range(23, 0, -1):
    day = (first_recent - timedelta(days=back)).isoformat()
    bad = day in broken
    earlier.append({
        "date": day,
        "sleepHours": round(rng.uniform(6.6, 7.2) if bad else rng.uniform(7.3, 8.1), 1),
        "wakeUps": 2 if bad else rng.choice([0, 0, 1, 1, 1]),
        "doorOpens": int(day in exits),
        "sleepHeartRate": rng.randint(59, 63),
        "steps": rng.randrange(3800, 4800, 50),
        "napMinutes": rng.randrange(10, 35, 5),
        "missedDoses": 0,
    })

d["history"] = earlier + recent
PATH.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n")
print(f"Wrote {len(d['history'])} days, {d['history'][0]['date']} to {d['history'][-1]['date']}")
