"""Check the "his normal" model before a demo.

How do you know a model works? You write down, before you look, what it SHOULD say
about days where you already know the answer. Then you run it and see if it agrees.

Run it (from the project folder, nothing is deployed and nothing changes):
    .venv/bin/python modal/check_model.py
"""

import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from pattern_job import baseline  # noqa: E402  the same function Modal runs

FLAG_AT = 2.5  # keep in step with lib/baseline.ts

history = json.loads(pathlib.Path("data/dad.json").read_text())["history"]
result = baseline(history, {"door": True, "sleep": True, "meds": True}, FLAG_AT)
days = {d["date"]: d for d in result["days"]}

# What the model SHOULD do, written as (date, should it flag?, why).
EXPECTED: list[tuple[str, bool, str]] = [
    ("2026-12-02", True, "first day of the drift: naps up, steps down"),
    ("2026-12-03", True, "the worst day of the drift"),
    ("2026-12-04", True, "the mildest drift day, still shouldn't be missed"),
    ("2026-12-05", True, "today, still drifting"),
    ("2026-11-24", False, "one bad night on its own is not a pattern"),
    ("2026-11-15", False, "an ordinary day at the top of his normal range"),
]

failures = 0
for date, should_flag, why in EXPECTED:
    day = days[date]
    ok = day["flagged"] == should_flag
    failures += not ok
    mark = "ok  " if ok else "MISS"
    print(f"{mark} {date}  score {day['score']:.2f}  {'flag' if should_flag else 'leave alone'}: {why}")

print(f"\n{result['headline']}. {len(EXPECTED) - failures} of {len(EXPECTED)} checks passed.")
sys.exit(1 if failures else 0)
