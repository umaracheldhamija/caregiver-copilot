"""The pattern job, running on Modal.

It reads every device's nights together and finds what changed:
which recent nights were broken, when in the night the events cluster,
and whether the morning dose went unlogged after those nights.

Deploy (from the project folder):
    .venv/bin/modal deploy modal/pattern_job.py
Then put the URL it prints into .env.local as MODAL_PATTERN_URL.

lib/patterns.ts is the same logic in TypeScript, used when Modal can't be reached.
Keep the two in step.
"""

import modal

app = modal.App("caregiver-patterns")
image = modal.Image.debian_slim(python_version="3.12").pip_install("fastapi[standard]")

NIGHT_START = 22 * 60  # 10 PM
WINDOW = 90  # minutes: the length of the "most events happen here" band
BROKEN_AT = 2  # wake-ups or door events that make a night "broken"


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


def analyse(nights: list[dict]) -> dict:
    broken = [n for n in nights if len(n["events"]) >= BROKEN_AT]

    # The run of broken nights leading up to today.
    streak: list[dict] = []
    for n in reversed(nights):
        if len(n["events"]) < BROKEN_AT:
            break
        streak.insert(0, n)
    if not streak:
        return {"brokenDates": [], "streak": 0, "band": None, "text": "No broken nights lately.", "basis": f"Based on {len(nights)} nights"}

    # The 90-minute window (on the half hour) holding the most events in the streak.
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


@app.function(image=image)
@modal.fastapi_endpoint(method="POST")
def find_pattern(payload: dict) -> dict:
    return analyse(payload.get("nights", []))


@app.local_entrypoint()
def main():
    """Try it without deploying: .venv/bin/modal run modal/pattern_job.py"""
    import json
    import pathlib

    nights = json.loads(pathlib.Path("data/dad.json").read_text())["nights"]
    print(json.dumps(analyse(nights), indent=2))
